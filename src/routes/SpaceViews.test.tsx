// The WebGL experience (timeline tunnel, observatory hall, cosmos) with the three.js scenes
// replaced by stubs: what is tested here is the HTML interface driving them.
import { act, fireEvent, screen, within } from "@testing-library/react";
import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";
import type HallScene3D from "../components/three/HallScene3D";
import type Timeline3D from "../components/three/Timeline3D";
import { getExhibit } from "../lib/exhibits";
import { hallExhibits, proceduralSlots } from "../three/hallLayout";
import { renderRoute } from "../test/render";

const scene = vi.hoisted(() => ({
  timeline: null as unknown as ComponentProps<typeof Timeline3D>,
  hall: null as unknown as ComponentProps<typeof HallScene3D>,
}));

vi.mock("../components/three/Timeline3D", () => ({
  default: (props: ComponentProps<typeof Timeline3D>) => {
    scene.timeline = props;
    return <div data-testid="timeline-3d" />;
  },
}));
vi.mock("../components/three/HallScene3D", () => ({
  default: (props: ComponentProps<typeof HallScene3D>) => {
    scene.hall = props;
    return <div data-testid="hall-3d" data-mode={props.mode} />;
  },
}));
vi.mock("../components/three/CosmosCanvas", () => ({
  default: () => <div data-testid="cosmos" />,
}));

// this browser "has" WebGL (hasWebGL() caches its first answer for the whole file)
HTMLCanvasElement.prototype.getContext = (() => ({})) as unknown as HTMLCanvasElement["getContext"];

const crispr = getExhibit("crispr-2012")!;

async function openTimeline() {
  const view = renderRoute("/frise");
  await screen.findByTestId("timeline-3d");
  const slider = screen.getByRole("slider", { name: "Année" });
  const stage = screen.getByTestId("timeline-3d").closest<HTMLElement>(".fixed")!;
  return { ...view, slider, stage };
}

describe("space-time timeline", () => {
  it("starts in 2006 with the scrubber and the tunnel", async () => {
    const { slider } = await openTimeline();
    expect(screen.getByRole("heading", { level: 1, name: "De 2006 à 2046" })).toBeInTheDocument();
    expect(slider).toHaveValue("2006");
    expect(slider).toHaveAttribute("aria-valuetext", "2006, archive authentique");
  });

  it("steps to the next and previous exhibit with the arrow buttons", async () => {
    const { user, slider } = await openTimeline();
    await user.click(screen.getByRole("button", { name: "Œuvre précédente" }));
    expect(slider).toHaveValue("2006");
    await user.click(screen.getByRole("button", { name: "Œuvre suivante" }));
    expect(Number(slider.getAttribute("value"))).toBeGreaterThan(2006);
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

  it("travels with the wheel and with a touch drag, not a mouse drag", async () => {
    const { slider, stage } = await openTimeline();
    fireEvent.wheel(stage, { deltaY: 100 });
    expect(slider).toHaveValue("2007");

    fireEvent.pointerDown(stage, { pointerType: "mouse", clientY: 100 });
    fireEvent.pointerMove(window, { clientY: 0 });
    expect(slider).toHaveValue("2007");

    fireEvent.pointerDown(stage, { pointerType: "touch", clientY: 100 });
    fireEvent.pointerMove(window, { clientY: 60 });
    expect(slider).toHaveValue("2009");
    fireEvent.pointerUp(window);
    fireEvent.pointerMove(window, { clientY: 0 });
    expect(slider).toHaveValue("2009");
  });

  it("travels with the year slider", async () => {
    const { slider } = await openTimeline();
    fireEvent.change(slider, { target: { value: "2030" } });
    expect(slider).toHaveAttribute("aria-valuetext", "2030, souvenir du futur");
  });

  it("jumps to an exhibit from its dot, and arrows move between dots", async () => {
    const { user, slider } = await openTimeline();
    const dot = screen.getByRole("button", { name: `${crispr.year} : ${crispr.title}` });
    await user.click(dot);
    expect(slider).toHaveValue(String(crispr.year));

    act(() => scene.timeline.onYear(crispr.year));
    expect(dot).toHaveAttribute("aria-current", "true");

    const dots = within(screen.getByRole("list", { name: "Œuvres de la frise" })).getAllByRole("button");
    const i = dots.indexOf(dot);
    fireEvent.keyDown(dot, { key: "ArrowRight" });
    expect(dots[i + 1]).toHaveFocus();
    fireEvent.keyDown(dots[i + 1]!, { key: "ArrowLeft" });
    expect(dot).toHaveFocus();
    fireEvent.keyDown(dot, { key: "a" });
    expect(dot).toHaveFocus();
  });

  it.each([2010, 2026, 2040])("shows the year %i reported by the camera", async (year) => {
    await openTimeline();
    act(() => scene.timeline.onYear(year));
    expect(screen.getAllByText(String(year)).length).toBeGreaterThan(0);
  });

  it("shows the hovered exhibit and opens it from the scene", async () => {
    const { router } = await openTimeline();
    act(() => scene.timeline.onHover(crispr.id));
    expect(screen.getByRole("link", { name: "Ouvrir la fiche" })).toHaveAttribute("href", `/expo/${crispr.id}`);
    expect(screen.getByText(`${crispr.year} : ${crispr.title}`)).toBeInTheDocument();

    await act(() => scene.timeline.onOpen(crispr.id));
    expect(router.state.location.pathname).toBe(`/expo/${crispr.id}`);
  });
});

async function openHall(response?: Response | Error) {
  if (response) {
    vi.stubGlobal("fetch", vi.fn(() => (response instanceof Error ? Promise.reject(response) : Promise.resolve(response))));
  }
  const view = renderRoute("/hall-3d");
  const hall = await screen.findByTestId("hall-3d", {}, { timeout: 10_000 });
  const drawer = screen.getByRole("navigation", { name: "Pièces du hall" });
  return { ...view, hall, drawer };
}

describe("observatory hall", () => {
  it.each([
    ["a missing model", undefined, "procedural"],
    ["an HTML page instead of a model", new Response(null, { status: 200, headers: { "content-type": "text/html" } }), "procedural"],
    ["a network error", new Error("offline"), "procedural"],
    ["a real .glb model", new Response(null, { status: 200, headers: { "content-type": "model/gltf-binary" } }), "glb"],
  ])("uses the right hall for %s", async (_label, response, mode) => {
    const { hall } = await openHall(response);
    expect(hall).toHaveAttribute("data-mode", mode);
    expect(scene.hall.slots).toHaveLength(hallExhibits.length);
  });

  it("uses the slots found in the .glb model once it has loaded", async () => {
    const { user, drawer } = await openHall(new Response(null, { headers: { "content-type": "model/gltf-binary" } }));
    act(() => scene.hall.onGlbSlots(proceduralSlots().slice(0, 2)));
    await user.click(within(drawer).getByRole("button", { name: "Masquer les pièces" }));
    expect(within(drawer).getByRole("button", { name: "Pièces exposées (2)" })).toHaveAttribute("aria-expanded", "false");
  });

  it("moves through the pieces with the keyboard and shows the one in focus", async () => {
    const { drawer } = await openHall();
    const [first, second] = within(drawer).getAllByRole("button").slice(1);
    act(() => first!.focus());
    expect(screen.getByRole("link", { name: "Ouvrir la fiche" })).toHaveAttribute("href", `/expo/${scene.hall.slots[0]!.exhibit.id}`);
    expect(scene.hall.focusedId).toBe(scene.hall.slots[0]!.exhibit.id);

    fireEvent.keyDown(first!, { key: "ArrowDown" });
    expect(second).toHaveFocus();
    fireEvent.keyDown(second!, { key: "ArrowLeft" });
    expect(first).toHaveFocus();
    fireEvent.keyDown(first!, { key: "ArrowUp" });
    expect(first).not.toHaveFocus();
    fireEvent.keyDown(document.activeElement!, { key: "x" });

    fireEvent.click(within(drawer).getByRole("button", { name: "Revenir à la vue d'ensemble" }));
    expect(scene.hall.focusedId).toBeNull();
  });

  it("ignores list keys when no piece has focus", async () => {
    const { drawer } = await openHall();
    fireEvent.keyDown(within(drawer).getByRole("list"), { key: "ArrowDown" });
    expect(scene.hall.focusedId).toBeNull();
  });

  it("follows the mouse in the list and in the scene, and opens pieces", async () => {
    const { user, drawer, router } = await openHall();
    const piece = within(drawer).getAllByRole("button")[1]!;
    fireEvent.mouseEnter(piece);
    expect(scene.hall.focusedId).toBe(scene.hall.slots[0]!.exhibit.id);

    act(() => scene.hall.onHover(crispr.id));
    expect(screen.getByRole("link", { name: "Ouvrir la fiche" })).toHaveAttribute("href", `/expo/${crispr.id}`);

    await user.click(piece);
    expect(router.state.location.pathname).toBe(`/expo/${scene.hall.slots[0]!.exhibit.id}`);
  });

  it("opens a piece clicked in the scene", async () => {
    const { router } = await openHall();
    await act(() => scene.hall.onOpen(crispr.id));
    expect(router.state.location.pathname).toBe(`/expo/${crispr.id}`);
  });
});

describe("cosmos background", () => {
  it("is drawn behind the pages when WebGL is available", async () => {
    renderRoute("/a-propos");
    expect(await screen.findByTestId("cosmos")).toBeInTheDocument();
  });
});
