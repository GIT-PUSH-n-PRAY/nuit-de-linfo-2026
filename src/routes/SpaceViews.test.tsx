// The WebGL experience (chrono corridor, museum galleries, cosmos) with the three.js scenes
// replaced by stubs: what is tested here is the HTML interface driving them.
import { act, fireEvent, screen, within } from "@testing-library/react";
import type { ComponentProps } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type MuseumScene from "../components/three/museum/MuseumScene";
import type Timeline3D from "../components/three/Timeline3D";
import { a11yStore } from "../context/a11yStore";
import { exhibits, getExhibit } from "../lib/exhibits";
import { OVERVIEW_Z } from "../three/museumLayout";
import { renderRoute } from "../test/render";

const scene = vi.hoisted(() => ({
  timeline: null as unknown as ComponentProps<typeof Timeline3D>,
  museum: null as unknown as ComponentProps<typeof MuseumScene>,
}));

vi.mock("../components/three/Timeline3D", () => ({
  default: (props: ComponentProps<typeof Timeline3D>) => {
    scene.timeline = props;
    return <div data-testid="timeline-3d" />;
  },
}));
vi.mock("../components/three/museum/MuseumScene", () => ({
  default: (props: ComponentProps<typeof MuseumScene>) => {
    scene.museum = props;
    return <div data-testid="museum-3d" />;
  },
}));
vi.mock("../components/three/CosmosCanvas", () => ({
  default: () => <div data-testid="cosmos" />,
}));

// this browser "has" WebGL (hasWebGL() caches its first answer for the whole file)
HTMLCanvasElement.prototype.getContext = (() => ({})) as unknown as HTMLCanvasElement["getContext"];

afterEach(() => {
  vi.useRealTimers(); // safety net: a failing fake-timer test must not hang the next ones
  a11yStore.reset();
});

const crispr = getExhibit("crispr-2012")!;
const dotName = new RegExp(`^${crispr.year} : ${crispr.title}`);

/* ------------------------------------------------------------------ */
/* Chrono corridor (/frise)                                           */
/* ------------------------------------------------------------------ */

async function openTimeline() {
  const view = renderRoute("/frise");
  const tunnel = await screen.findByTestId("timeline-3d");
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
    expect(router.state.location.pathname).toBe(`/expo/${crispr.id}`);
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
    expect(router.state.location.pathname).toBe(`/expo/${crispr.id}`);
  });

  it("switches to the accessible 2D timeline", async () => {
    const { user } = await openTimeline();
    await user.click(screen.getByRole("button", { name: "Vue 2D accessible" }));
    expect(await screen.findByRole("heading", { level: 1, name: "La frise, de 2006 à 2046" })).toBeInTheDocument();
  });
});

/* ------------------------------------------------------------------ */
/* Museum galleries (/hall-3d, /salle/:roomId)                        */
/* ------------------------------------------------------------------ */

async function openGallery(url = "/hall-3d") {
  const view = renderRoute(url);
  const museum = await screen.findByTestId("museum-3d", {}, { timeout: 10_000 });
  const drawer = screen.getByRole("navigation", { name: "Pièces exposées" });
  const pieces = within(drawer).getAllByRole("button").slice(1, -1);
  const titlePanel = screen.getByRole("heading", { level: 1 }).closest<HTMLElement>(".glass")!;
  return { ...view, museum, drawer, pieces, titlePanel };
}

describe("museum hall", () => {
  it("lays out every exhibit along the corridor, starting in the archives", async () => {
    const { titlePanel } = await openGallery();
    expect(screen.getByRole("heading", { level: 1, name: "Le hall" })).toBeInTheDocument();
    expect(scene.museum.layout.stations).toHaveLength(exhibits.length);
    expect(scene.museum.withWhale).toBe(true);
    expect(within(titlePanel).getByText("L'Aile des Archives")).toBeInTheDocument();

    act(() => scene.museum.onWing("observatoire"));
    expect(within(titlePanel).getByText("L'Observatoire Prospectif")).toBeInTheDocument();
  });

  it("folds and unfolds the drawer of pieces", async () => {
    const { user, drawer } = await openGallery();
    await user.click(within(drawer).getByRole("button", { name: "Masquer les pièces" }));
    expect(within(drawer).getByRole("button", { name: `Pièces exposées (${exhibits.length})` })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  it("moves through the pieces with the keyboard and shows the one in focus", async () => {
    const { drawer, pieces } = await openGallery();
    const [first, second] = pieces;
    act(() => first!.focus());
    const firstId = scene.museum.layout.stations[0]!.exhibit.id;
    expect(scene.museum.focusedId).toBe(firstId);
    expect(screen.getByRole("link", { name: "Ouvrir la fiche" })).toHaveAttribute("href", `/expo/${firstId}`);

    fireEvent.keyDown(first!, { key: "ArrowDown" });
    expect(second).toHaveFocus();
    fireEvent.keyDown(second!, { key: "ArrowLeft" });
    expect(first).toHaveFocus();
    fireEvent.keyDown(first!, { key: "ArrowUp" });
    expect(pieces.at(-1)).toHaveFocus();
    fireEvent.keyDown(document.activeElement!, { key: "x" });

    fireEvent.click(within(drawer).getByRole("button", { name: "Revenir à l'entrée" }));
    expect(scene.museum.focusedId).toBeNull();
    expect(scene.museum.walk.current).toBe(OVERVIEW_Z);
  });

  it("ignores list keys when no piece has focus", async () => {
    const { drawer } = await openGallery();
    fireEvent.keyDown(within(drawer).getByRole("list"), { key: "ArrowDown" });
    expect(scene.museum.focusedId).toBeNull();
  });

  it("follows the mouse over the list, and opens a piece from it", async () => {
    const { user, pieces, router } = await openGallery();
    fireEvent.mouseEnter(pieces[2]!);
    const id = scene.museum.layout.stations[2]!.exhibit.id;
    expect(scene.museum.focusedId).toBe(id);
    await user.click(pieces[2]!);
    expect(router.state.location.pathname).toBe(`/expo/${id}`);
  });

  it("in the scene, a first click brings a piece closer and a second opens it", async () => {
    const { router } = await openGallery();
    act(() => scene.museum.onSelect("no-such-exhibit"));
    expect(scene.museum.focusedId).toBeNull();

    act(() => scene.museum.onSelect(crispr.id));
    expect(scene.museum.focusedId).toBe(crispr.id);
    await act(() => scene.museum.onSelect(crispr.id));
    expect(router.state.location.pathname).toBe(`/expo/${crispr.id}`);
  });

  it("shows the piece hovered in the scene and opens it from its label", async () => {
    const { user, router } = await openGallery();
    act(() => scene.museum.onHover(crispr.id));
    await user.click(screen.getByRole("link", { name: "Ouvrir la fiche" }));
    expect(router.state.location.pathname).toBe(`/expo/${crispr.id}`);
  });

  it("walks with the wheel, leaving the piece in focus", async () => {
    const { museum } = await openGallery();
    fireEvent.wheel(museum, { deltaY: 100 });
    expect(scene.museum.walk.current).toBeCloseTo(OVERVIEW_Z - 1.2);
    fireEvent.wheel(museum, { deltaY: -10_000 });
    expect(scene.museum.walk.current).toBe(OVERVIEW_Z);

    act(() => scene.museum.onSelect(crispr.id));
    fireEvent.wheel(museum, { deltaY: 1 });
    expect(scene.museum.focusedId).toBeNull();
  });

  it("walks when dragged, and a drag never counts as a click", async () => {
    const { museum, pieces } = await openGallery();
    // only now: findBy* polls with setTimeout, so faking it earlier would hang the lookup
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    try {
      act(() => scene.museum.onSelect(crispr.id));

      fireEvent.pointerDown(pieces[0]!, { clientY: 100 }); // on the HUD: not a drag
      fireEvent.pointerMove(museum, { clientY: 0, buttons: 1 });
      expect(scene.museum.walk.current).toBe(OVERVIEW_Z);

      fireEvent.pointerDown(museum, { clientY: 100 });
      fireEvent.pointerMove(museum, { clientY: 98, buttons: 1 }); // a jitter, not a drag
      fireEvent.pointerMove(museum, { clientY: 0, buttons: 0 }); // button released
      expect(scene.museum.focusedId).toBe(crispr.id);
      fireEvent.pointerMove(museum, { clientY: 50, buttons: 1 });
      expect(scene.museum.focusedId).toBeNull();
      expect(scene.museum.walk.current).not.toBe(OVERVIEW_Z);

      act(() => scene.museum.onSelect(crispr.id)); // the click that ends the drag
      expect(scene.museum.focusedId).toBeNull();
      fireEvent.pointerUp(museum);
      act(() => vi.runAllTimers());
      act(() => scene.museum.onSelect(crispr.id));
      expect(scene.museum.focusedId).toBe(crispr.id);
    } finally {
      vi.useRealTimers();
    }
  });

  it("switches to the accessible 2D list", async () => {
    const { user } = await openGallery();
    await user.click(screen.getByRole("button", { name: "Vue 2D accessible" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Le hall du musée" })).toBeInTheDocument();
  });
});

describe("rooms in 3D", () => {
  it("walks one universe, with a selector to jump to the others", async () => {
    const { user, router } = await openGallery("/salle/espace");
    expect(scene.museum.withWhale).toBe(true);
    expect(scene.museum.layout.stations.every((s) => s.exhibit.room === "espace")).toBe(true);
    expect(screen.getByText(/^Univers \/\/ \d\d — 0\/\d souvenirs restaurés$/)).toBeInTheDocument();

    const selector = screen.getByRole("navigation", { name: "Changer de salle" });
    const links = within(selector).getAllByRole("link");
    expect(links.filter((l) => l.getAttribute("aria-current") === "page")).toHaveLength(1);
    await user.click(links.find((l) => l.getAttribute("href") === "/salle/climat")!);
    expect(router.state.location.pathname).toBe("/salle/climat");
  });

  it("has no whale outside the space universe", async () => {
    await openGallery("/salle/climat");
    expect(scene.museum.withWhale).toBe(false);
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
