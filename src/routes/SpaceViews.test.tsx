// The WebGL experience (chrono corridor, museum galleries, cosmos) with the three.js scenes
// replaced by stubs: what is tested here is the HTML interface driving them.
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { useLayoutEffect, type ComponentProps } from "react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type GalleryScene from "../components/three/museum/GalleryScene";
import type Timeline3D from "../components/three/Timeline3D";
import { a11yStore } from "../context/a11yStore";
import { exhibits, getExhibit } from "../lib/exhibits";
import { GUIDE_STATION, ROTUNDA_POSE, SPAWN, wingEntrance } from "../three/museumPlan";
import type { Guide } from "../features/guide/store";
import { renderRoute } from "../test/render";

const scene = vi.hoisted(() => ({
  timeline: null as unknown as ComponentProps<typeof Timeline3D>,
  museum: null as unknown as ComponentProps<typeof GalleryScene>,
}));

vi.mock("../components/three/Timeline3D", () => ({
  default: function FakeTimeline3D(props: ComponentProps<typeof Timeline3D>) {
    // the committed render's props, as for the museum below
    useLayoutEffect(() => {
      scene.timeline = props;
    });
    return <div data-testid="timeline-3d" />;
  },
}));
vi.mock("../components/three/museum/GalleryScene", () => ({
  default: function FakeGalleryScene(props: ComponentProps<typeof GalleryScene>) {
    // keep the props of the render React commits: React 19 may also render the scene in a pass it
    // throws away (with another nav), and a test driving that nav would see the screen never change
    useLayoutEffect(() => {
      scene.museum = props;
    });
    return <div data-testid="museum-3d" />;
  },
}));
vi.mock("../components/three/CosmosCanvas", () => ({
  default: () => <div data-testid="cosmos" />,
}));

// this browser "has" WebGL (hasWebGL() caches its first answer for the whole file)
HTMLCanvasElement.prototype.getContext = (() => ({})) as unknown as HTMLCanvasElement["getContext"];

// pages load their code on first visit (router.tsx): compile them once here, so that no test spends
// its time budget waiting for the test runner to transform a page under a busy parallel run
vi.setConfig({ testTimeout: 20_000 });
beforeAll(async () => {
  await Promise.all([
    import("./Timeline"),
    import("./Exhibit"),
    import("./Hall3D"),
    import("./Room"),
    import("./Rooms"),
    import("../components/MuseumExperience"),
  ]);
}, 60_000);

afterEach(() => {
  vi.useRealTimers(); // safety net: a failing fake-timer test must not hang the next ones
  a11yStore.reset();
});

const crispr = getExhibit("crispr-2012")!;
const dotName = new RegExp(`^${crispr.year} : ${crispr.title}`);

/* ------------------------------------------------------------------ */
/* Chrono corridor (/frise)                                           */
/* ------------------------------------------------------------------ */

/**
 * Lets React finish what the first paint started: effects (keyboard listeners, the stubs' props)
 * run after the scene appears, and a test acting before them saw nothing happen, now and then.
 */
async function settle() {
  await act(async () => {
    await new Promise((r) => setTimeout(r, 0));
  });
}

async function openTimeline() {
  const view = renderRoute("/frise");
  const tunnel = await screen.findByTestId("timeline-3d", {}, { timeout: 10_000 });
  await settle();
  const slider = screen.getByRole("slider", { name: "Année" });
  const stage = tunnel.closest<HTMLElement>(".fixed")!;
  return { ...view, slider, stage, tunnel };
}

describe("chrono corridor", () => {
  it("starts in 2006 with the scrubber, the corridor and the memory count", async () => {
    const { slider } = await openTimeline();
    expect(screen.getByRole("heading", { level: 1, name: "De 2006 à 2046" })).toBeInTheDocument();
    expect(slider).toHaveValue("2006");
    expect(slider).toHaveAttribute("aria-valuetext", "2006, archive authentique");
    expect(screen.getByText(`Mémoire restaurée : 0/${exhibits.length}`)).toBeInTheDocument();
  });

  it("steps to the next exhibit and turns the camera to it", async () => {
    const { user, slider } = await openTimeline();
    await user.click(screen.getByRole("button", { name: "Œuvre précédente" }));
    expect(slider).toHaveValue("2006");
    expect(scene.timeline.focusId).toBeNull();

    await user.click(screen.getByRole("button", { name: "Œuvre suivante" }));
    expect(Number(slider.getAttribute("value"))).toBeGreaterThan(2006);
    expect(scene.timeline.focusId).toBe(scene.timeline.stops[0]!.exhibit.id);
  });

  it.each([
    ["End", "2046"],
    ["Home", "2006"],
  ])("jumps with the %s key from anywhere on the page", async (key, expected) => {
    const { slider } = await openTimeline();
    fireEvent.keyDown(window, { key: "End" });
    fireEvent.keyDown(window, { key });
    expect(slider).toHaveValue(expected);
  });

  it("travels with PageDown/PageUp and ignores keys meant for a form field", async () => {
    const { slider } = await openTimeline();
    fireEvent.keyDown(window, { key: "PageDown" });
    const after = slider.getAttribute("value");
    expect(Number(after)).toBeGreaterThan(2006);
    fireEvent.keyDown(slider, { key: "End" });
    fireEvent.keyDown(window, { key: "Enter" });
    expect(slider).toHaveValue(after);
    fireEvent.keyDown(window, { key: "PageUp" });
    expect(slider).toHaveValue("2006");
  });

  it("travels with the wheel over the corridor, not over the HUD", async () => {
    const { slider, tunnel } = await openTimeline();
    fireEvent.wheel(tunnel, { deltaY: 100 });
    expect(slider).toHaveValue("2007");
    fireEvent.wheel(slider, { deltaY: 500 });
    expect(slider).toHaveValue("2007");
  });

  it("travels when the corridor is dragged with the button held", async () => {
    const { slider, tunnel } = await openTimeline();
    fireEvent.pointerDown(slider, { clientY: 100 }); // on the HUD: not a drag
    fireEvent.pointerMove(window, { clientY: 0, buttons: 1 });
    expect(slider).toHaveValue("2006");

    fireEvent.pointerDown(tunnel, { clientY: 100 });
    fireEvent.pointerMove(window, { clientY: 99, buttons: 1 }); // too small to count
    fireEvent.pointerMove(window, { clientY: 0, buttons: 0 }); // button released
    expect(slider).toHaveValue("2006");
    fireEvent.pointerMove(window, { clientY: 0, buttons: 1 });
    expect(slider).toHaveValue("2009");

    fireEvent.pointerUp(window);
    fireEvent.pointerMove(window, { clientY: -300, buttons: 1 });
    expect(slider).toHaveValue("2009");
  });

  it("roams with the year slider and the decade buttons", async () => {
    const { user, slider } = await openTimeline();
    fireEvent.change(slider, { target: { value: "2030" } });
    expect(slider).toHaveAttribute("aria-valuetext", "2030, souvenir du futur");
    expect(scene.timeline.focusId).toBeNull();
    await user.click(screen.getByRole("button", { name: "Aller en 2036" }));
    expect(slider).toHaveValue("2036");
  });

  it("marks unrestored memories on their dot, and restored ones as lit", async () => {
    window.localStorage.setItem("musee-futur:visited", JSON.stringify([crispr.id]));
    await openTimeline();
    expect(screen.getByRole("button", { name: `${crispr.year} : ${crispr.title}` })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /\(souvenir effacé\)$/ })).toHaveLength(exhibits.length - 1);
    expect(screen.getByText(`Mémoire restaurée : 1/${exhibits.length}`)).toBeInTheDocument();
  });

  it("turns to a focused dot, opens it on activation, and arrows move between dots", async () => {
    const { slider, router } = await openTimeline();
    const dot = screen.getByRole("button", { name: dotName });
    act(() => dot.focus());
    expect(slider).toHaveValue(String(crispr.year));
    expect(scene.timeline.focusId).toBe(crispr.id);
    expect(dot).toHaveAttribute("aria-current", "true");

    const dots = within(screen.getByRole("list", { name: "Œuvres de la frise" })).getAllByRole("button");
    const i = dots.indexOf(dot);
    fireEvent.keyDown(dot, { key: "ArrowRight" });
    expect(dots[i + 1]).toHaveFocus();
    fireEvent.keyDown(dots[i + 1]!, { key: "ArrowLeft" });
    expect(dot).toHaveFocus();
    fireEvent.keyDown(dot, { key: "a" });
    expect(dot).toHaveFocus();

    fireEvent.click(dot);
    await waitFor(() => expect(router.state.location.pathname).toBe(`/expo/${crispr.id}`));
  });

  it("turns to a dot clicked while another exhibit is in front", async () => {
    const { slider } = await openTimeline();
    fireEvent.click(screen.getByRole("button", { name: dotName }));
    expect(slider).toHaveValue(String(crispr.year));
  });

  it.each([2010, 2026, 2040])("shows the year %i reported by the camera", async (year) => {
    await openTimeline();
    act(() => scene.timeline.onYear(year));
    expect(screen.getAllByText(String(year)).length).toBeGreaterThan(0);
  });

  it("in the corridor, a first click turns to an exhibit and a second opens it", async () => {
    const { slider, router } = await openTimeline();
    act(() => scene.timeline.onOpen("no-such-exhibit"));
    expect(slider).toHaveValue("2006");

    act(() => scene.timeline.onOpen(crispr.id));
    expect(slider).toHaveValue(String(crispr.year));
    expect(router.state.location.pathname).toBe("/frise");

    await act(() => scene.timeline.onOpen(crispr.id));
    expect(router.state.location.pathname).toBe(`/expo/${crispr.id}`);
  });

  it("shows the hovered exhibit with a link to its page", async () => {
    const { user, router } = await openTimeline();
    act(() => scene.timeline.onHover(crispr.id));
    expect(screen.getByText(`${crispr.year} : ${crispr.title}`)).toBeInTheDocument();
    await user.click(screen.getByRole("link", { name: "Ouvrir la fiche" }));
    await waitFor(() => expect(router.state.location.pathname).toBe(`/expo/${crispr.id}`));
  });

  it("switches to the accessible 2D timeline", async () => {
    const { user } = await openTimeline();
    await user.click(screen.getByRole("button", { name: "Vue 2D accessible" }));
    expect(await screen.findByRole("heading", { level: 1, name: "La frise, de 2006 à 2046" })).toBeInTheDocument();
  });
});

/* ------------------------------------------------------------------ */
/* Museum galleries (/, /salle/:roomId)                               */
/* ------------------------------------------------------------------ */

async function openGallery(url = "/") {
  const view = renderRoute(url);
  const museum = await screen.findByTestId("museum-3d", {}, { timeout: 10_000 });
  await settle();
  const nav = scene.museum.nav;
  const drawer = screen.getByRole("navigation", { name: "Œuvres exposées" });
  // the fold toggle, then the rotunda's stations (MNÉMO's table, the guided tour, the coffee counter), then the exhibits
  const pieces = () => within(drawer).getAllByRole("button").slice(4);
  const table = () => within(drawer).getAllByRole("button")[1]!;
  const tour = () => within(drawer).getAllByRole("button")[2]!;
  /** the list starts folded: unfold it */
  const openList = () => fireEvent.click(within(drawer).getByRole("button", { name: `Toutes les œuvres (${exhibits.length})` }));
  const titlePanel = screen.getByRole("heading", { level: 1 }).closest<HTMLElement>(".glass")!;
  const stage = museum.closest<HTMLElement>(".fixed")!;
  const live = () => document.querySelector<HTMLElement>("p.sr-only[aria-live=polite]")!.textContent;
  return { ...view, museum, nav, drawer, pieces, table, tour, openList, titlePanel, stage, live };
}

const enzyme = getExhibit("enzyme-plastique-2018")!; // has a model with hotspots

describe("museum", () => {
  it("opens on the forecourt, one bay per exhibit, and names the place you walk into", async () => {
    const { nav, titlePanel } = await openGallery();
    expect(screen.getByRole("heading", { level: 1, name: "Le parvis" })).toBeInTheDocument();
    expect(nav.plan.bays).toHaveLength(exhibits.length);
    expect(nav.pose).toMatchObject({ x: SPAWN.x, z: SPAWN.z });

    act(() => nav.set({ zone: { kind: "entrance", part: "foyer" } }));
    expect(screen.getByRole("heading", { level: 1, name: "Le hall d'accueil" })).toBeInTheDocument();
    act(() => nav.set({ zone: { kind: "rotunda" } }));
    expect(screen.getByRole("heading", { level: 1, name: "La rotonde" })).toBeInTheDocument();

    act(() => nav.set({ zone: { kind: "wing", wing: 0, era: "future" } }));
    expect(screen.getByRole("heading", { level: 1, name: "Climat & Énergie" })).toBeInTheDocument();
    expect(within(titlePanel).getByText("Souvenirs du futur, 2027 → 2046")).toBeInTheDocument();
    expect(titlePanel).toHaveAttribute("data-era", "future");
  });

  it("walks to a room from its button, back to the rotunda, and out to the entrance", async () => {
    const { user, nav } = await openGallery();
    const rooms = screen.getByRole("navigation", { name: "Aller dans une salle" });
    await user.click(within(rooms).getByRole("button", { name: "3 Espace, Espace & Océans" }));
    const goal = wingEntrance(nav.plan.wings[2]!);
    expect(nav.path.at(-1)).toMatchObject({ x: goal.x, z: goal.z });
    await user.click(within(rooms).getByRole("button", { name: /Rotonde/ }));
    expect(nav.path.at(-1)).toMatchObject({ x: ROTUNDA_POSE.x, z: ROTUNDA_POSE.z });
    await user.click(within(rooms).getByRole("button", { name: /Entrée/ }));
    expect(nav.path.at(-1)).toMatchObject({ x: SPAWN.x, z: SPAWN.z });
  });

  it("walks and turns with held keys, changes room with digits, and ignores form fields", async () => {
    const { nav } = await openGallery();
    fireEvent.keyDown(window, { key: "ArrowLeft", code: "ArrowLeft" });
    fireEvent.keyDown(window, { key: "w", code: "KeyW" });
    expect([...nav.keys]).toEqual(["left", "forward"]);
    fireEvent.keyUp(window, { key: "ArrowLeft", code: "ArrowLeft" });
    fireEvent.keyUp(window, { key: "w", code: "KeyW" });
    expect(nav.keys.size).toBe(0);

    fireEvent.keyDown(window, { key: "4", code: "Digit4" });
    const goal = wingEntrance(nav.plan.wings[3]!);
    expect(nav.path.at(-1)).toMatchObject({ x: goal.x, z: goal.z });
    fireEvent.keyDown(window, { key: "Home", code: "Home" });
    expect(nav.path.at(-1)).toMatchObject({ x: ROTUNDA_POSE.x, z: ROTUNDA_POSE.z });
    fireEvent.keyDown(window, { key: "End", code: "End" });
    expect(nav.path.at(-1)).toMatchObject({ x: SPAWN.x, z: SPAWN.z });

    const input = document.createElement("input");
    document.body.append(input);
    fireEvent.keyDown(input, { key: "ArrowUp", code: "ArrowUp" });
    expect(nav.keys.size).toBe(0);
    input.remove();

    fireEvent.blur(window);
    expect(nav.keys.size).toBe(0);
  });

  it("lists every exhibit room by room; a first press walks up to it, a second inspects it, Échap comes back", async () => {
    const { user, nav, pieces, openList, live } = await openGallery();
    openList();
    const list = pieces();
    expect(list).toHaveLength(exhibits.length);
    const first = nav.plan.bays[0]!.exhibit;

    await user.click(list[0]!);
    expect(nav.get().focus).toBe(first.id);
    expect(list[0]).toHaveAttribute("aria-current", "location");
    expect(live()).toContain(`Devant : ${first.title}`);
    expect(screen.getByRole("link", { name: "Ouvrir la fiche" })).toHaveAttribute("href", `/expo/${first.id}`);

    await user.click(list[0]!);
    expect(nav.get().inspect).toEqual({ id: first.id, mode: first.model3d ? "model" : "image" });
    expect(live()).toContain(`Inspection : ${first.title}`);

    fireEvent.keyDown(document.body, { key: "Escape", code: "Escape" });
    expect(nav.get().inspect).toBeNull();
    expect(nav.get().focus).toBe(first.id);
    fireEvent.keyDown(document.body, { key: "Escape", code: "Escape" });
    expect(nav.get().focus).toBeNull();
  });

  it("lists MNÉMO's table first, under the rotunda: a press walks up to it, Entrée sits down, Échap gets up", async () => {
    const { user, nav, table, openList, live } = await openGallery();
    openList();
    expect(table()).toHaveTextContent("La Table du Temps");

    await user.click(table());
    expect(nav.get().focus).toBe("mnemo");
    expect(table()).toHaveAttribute("aria-current", "location");
    expect(live()).toContain("Devant : La Table du Temps");
    expect(screen.getByRole("button", { name: /Jouer/ })).toBeInTheDocument();

    fireEvent.keyDown(document.body, { key: "Enter", code: "Enter" });
    expect(nav.get().inspect).toEqual({ id: "mnemo", mode: "model" });
    expect(live()).toContain("MNÉMO vous attend");

    fireEvent.keyDown(document.body, { key: "Escape", code: "Escape" });
    expect(nav.get().inspect).toBeNull();
    expect(nav.get().focus).toBe("mnemo");
  });

  it("starts the guided tour from the kiosk or the list; moving pauses it, Échap ends it", async () => {
    const { user, nav, tour, openList, live, titlePanel } = await openGallery();
    const guide = () => (window as unknown as { __guide: Guide }).__guide;
    act(() => scene.museum.onSelect(GUIDE_STATION.id, "model"));
    expect(guide().get().status).toBe("loading");
    expect(await screen.findByText("Nova, votre guide, arrive…")).toBeInTheDocument();
    expect(titlePanel).not.toBeVisible();
    expect(live()).toContain("Visite guidée en cours");
    fireEvent.keyDown(document.body, { key: "Escape", code: "Escape" });
    expect(guide().get().status).toBe("off");
    expect(titlePanel).toBeVisible();

    openList();
    expect(tour()).toHaveTextContent("Visite guidée");
    await user.click(tour());
    act(() => guide().ready()); // Nova is there (the 3D scene is not drawn in these tests)
    expect(await screen.findByRole("region", { name: "Visite guidée" })).toHaveTextContent("étape 1 / ");
    // the visitor walks: the tour waits for them
    fireEvent.keyDown(window, { key: "w", code: "KeyW" });
    expect(guide().get().status).toBe("paused");
    fireEvent.keyUp(window, { key: "w", code: "KeyW" });
    // the kiosk again: the tour resumes
    act(() => scene.museum.onSelect(GUIDE_STATION.id, "model"));
    expect(guide().get().status).toBe("running");
    expect(nav.get().focus).toBeNull();
    fireEvent.keyDown(document.body, { key: "Escape", code: "Escape" });
    expect(guide().get().status).toBe("leaving");
    await waitFor(() => expect(screen.queryByRole("region", { name: "Visite guidée" })).not.toBeInTheDocument());
  });

  it("moves through the list with the arrow keys, without walking", async () => {
    const { nav, pieces, table, tour, openList } = await openGallery();
    openList();
    const list = pieces();
    act(() => list[0]!.focus());
    fireEvent.keyDown(list[0]!, { key: "ArrowDown", code: "ArrowDown" });
    expect(list[1]).toHaveFocus();
    fireEvent.keyDown(list[1]!, { key: "ArrowUp", code: "ArrowUp" });
    fireEvent.keyDown(list[0]!, { key: "ArrowUp", code: "ArrowUp" });
    // the rotunda's stations come first: the coffee counter, the guided tour, then MNÉMO's table
    const cafe = document.activeElement as HTMLElement;
    expect(cafe).toHaveTextContent("Le Café Litha");
    fireEvent.keyDown(cafe, { key: "ArrowUp", code: "ArrowUp" });
    expect(tour()).toHaveFocus();
    fireEvent.keyDown(tour(), { key: "ArrowUp", code: "ArrowUp" });
    expect(table()).toHaveFocus();
    fireEvent.keyDown(table(), { key: "ArrowUp", code: "ArrowUp" });
    expect(list.at(-1)).toHaveFocus();
    expect(nav.keys.size).toBe(0);
  });

  it("folds and unfolds the list", async () => {
    const { user, drawer } = await openGallery();
    const toggle = within(drawer).getByRole("button", { name: `Toutes les œuvres (${exhibits.length})` });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    await user.click(toggle);
    expect(within(drawer).getByRole("button", { name: "Masquer la liste" })).toHaveAttribute("aria-expanded", "true");
  });

  it("in the scene, a first click walks up to an exhibit, a second inspects it", async () => {
    const { nav } = await openGallery();
    act(() => scene.museum.onSelect(crispr.id, "image"));
    expect(nav.get()).toMatchObject({ focus: crispr.id, inspect: null });
    act(() => scene.museum.onSelect(crispr.id, "image"));
    expect(nav.get().inspect).toEqual({ id: crispr.id, mode: "image" });
    act(() => scene.museum.onSelect(crispr.id, "model")); // already inspected: nothing changes
    expect(nav.get().inspect).toEqual({ id: crispr.id, mode: "image" });
  });

  it("names what a click will do while an exhibit is hovered", async () => {
    const { nav } = await openGallery();
    act(() => nav.set({ hover: crispr.id }));
    expect(screen.getByText(`Approcher · ${crispr.title}`)).toBeInTheDocument();
    act(() => nav.set({ focus: crispr.id }));
    expect(screen.getByText(`Inspecter · ${crispr.title}`)).toBeInTheDocument();
  });

  it("inspects the object with its numbered hotspots, the picture, and comes back", async () => {
    const { user, nav } = await openGallery();
    act(() => nav.approach(enzyme.id));
    await user.click(screen.getByRole("button", { name: "Inspecter l'objet" }));
    expect(nav.get().inspect).toEqual({ id: enzyme.id, mode: "model" });
    for (const h of enzyme.hotspots ?? []) expect(screen.getByText(h.label)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Tourner l'objet vers la gauche" })).toBeInTheDocument();

    const keys: string[] = [];
    const spy = (e: KeyboardEvent) => keys.push(e.key);
    window.addEventListener("keydown", spy);
    await user.click(screen.getByRole("button", { name: "Zoomer" }));
    window.removeEventListener("keydown", spy);
    expect(keys).toContain("+");

    await user.click(screen.getByRole("button", { name: "Voir l'image" }));
    expect(nav.get().inspect).toEqual({ id: enzyme.id, mode: "image" });
    await user.click(screen.getByRole("button", { name: /Revenir/ }));
    expect(nav.get().inspect).toBeNull();
  });

  it("steps with the wheel, but not over the interface", async () => {
    const { nav, museum, titlePanel } = await openGallery();
    fireEvent.wheel(titlePanel, { deltaY: -100 });
    expect(nav.path).toHaveLength(0);
    fireEvent.wheel(museum, { deltaY: -100 });
    expect(nav.path).toHaveLength(1);
    expect(nav.path[0]!.z).toBeLessThan(SPAWN.z); // forward is -z at the spawn
  });

  it("turns when the view is dragged, and a jitter or a press on the interface is not a drag", async () => {
    const { nav, museum, titlePanel } = await openGallery();
    fireEvent.pointerDown(titlePanel, { clientX: 100, clientY: 100 });
    fireEvent.pointerMove(museum, { clientX: 300, clientY: 100, buttons: 1 });
    expect(nav.target.yaw).toBe(SPAWN.yaw);

    fireEvent.pointerDown(museum, { clientX: 100, clientY: 100 });
    fireEvent.pointerMove(museum, { clientX: 103, clientY: 100, buttons: 1 });
    expect(nav.target.yaw).toBe(SPAWN.yaw);
    fireEvent.pointerMove(museum, { clientX: 200, clientY: 100, buttons: 1 });
    expect(nav.target.yaw).toBeGreaterThan(SPAWN.yaw); // dragging right turns the view left
    fireEvent.pointerUp(museum);
  });

  it("has an on-screen pad: hold to move, one step per keyboard press", async () => {
    const { user, nav } = await openGallery();
    const left = screen.getByRole("button", { name: "Tourner à gauche" });
    fireEvent.pointerDown(left, { pointerId: 1 });
    expect(nav.keys.has("left")).toBe(true);
    fireEvent.pointerUp(left, { pointerId: 1 });
    expect(nav.keys.has("left")).toBe(false);

    left.focus();
    await user.keyboard("{Enter}");
    expect(nav.target.yaw).toBeCloseTo(SPAWN.yaw + Math.PI / 6);
  });

  it("opens the list of commands with ?", async () => {
    await openGallery();
    fireEvent.keyDown(window, { key: "?", code: "Slash" });
    expect(screen.getByRole("heading", { name: "Se déplacer dans le musée" })).toBeInTheDocument();
  });

  it("switches to the accessible 2D list", async () => {
    const { user } = await openGallery();
    await user.click(screen.getByRole("button", { name: "Vue 2D accessible" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Le hall du musée" })).toBeInTheDocument();
  });
});

describe("rooms in 3D", () => {
  it("starts at the room's doorway, and moves there when another room is opened", async () => {
    const { nav, router } = await openGallery("/salle/espace");
    const espace = nav.plan.wings.find((w) => w.room === "espace")!;
    expect(nav.pose).toMatchObject({ x: wingEntrance(espace).x, z: wingEntrance(espace).z });
    expect(screen.getByRole("heading", { level: 1, name: "Espace & Océans" })).toBeInTheDocument();
    expect(screen.getByText(/^Salle 3 sur 5 · 0\/\d souvenirs restaurés$/)).toBeInTheDocument();

    await act(() => router.navigate("/salle/climat"));
    const climat = nav.plan.wings.find((w) => w.room === "climat")!;
    expect(nav.pose).toMatchObject({ x: wingEntrance(climat).x, z: wingEntrance(climat).z });
    expect(screen.getByRole("heading", { level: 1, name: "Climat & Énergie" })).toBeInTheDocument();
  });

  it("shows the not-found page for an unknown universe", async () => {
    renderRoute("/salle/atlantide");
    expect(await screen.findByRole("heading", { level: 1 })).toBeInTheDocument();
    expect(screen.queryByTestId("museum-3d")).not.toBeInTheDocument();
  });
});

describe("cosmos background", () => {
  it("is drawn behind the pages when WebGL is available", async () => {
    renderRoute("/a-propos");
    expect(await screen.findByTestId("cosmos")).toBeInTheDocument();
  });
});
