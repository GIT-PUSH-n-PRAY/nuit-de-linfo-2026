// The exhibit inspector in a browser without WebGL: 360° turntable from video frames, or the flat image.
import { act, fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { makeExhibit } from "../test/factories";
import { media } from "../test/setup";
import { renderInApp } from "../test/render";
import { ExhibitInspector3D } from "./ExhibitInspector3D";

const orbiting = makeExhibit({ id: "orbite-2040", orbitFrames: 4 });
const frame = (n: number) => `/media/frames/orbite-2040/frame_00${n}.webp`;

/** `still`: no auto-rotation, so frames only change through the interaction under test. */
function renderTurntable({ still = true } = {}) {
  media.matches = still;
  const view = renderInApp(<ExhibitInspector3D exhibit={orbiting} restoring={false} />);
  const turntable = screen.getByRole("group", { name: /Vue sous 4 angles/ });
  const shown = () => turntable.querySelector("img")!.getAttribute("src");
  return { ...view, turntable, shown };
}

describe("ExhibitInspector3D without WebGL", () => {
  it("turns with the arrow keys and wraps around", async () => {
    const { user, turntable, shown } = renderTurntable();
    expect(shown()).toBe(frame(1));
    turntable.focus();
    await user.keyboard("{ArrowRight}");
    expect(shown()).toBe(frame(2));
    await user.keyboard("{ArrowLeft}{ArrowLeft}");
    expect(shown()).toBe(frame(4));
    await user.keyboard("{Enter}");
    expect(shown()).toBe(frame(4));
  });

  it("turns when dragged", () => {
    const { turntable, shown } = renderTurntable();
    turntable.setPointerCapture = vi.fn();
    fireEvent.pointerDown(turntable, { clientX: 0, pointerId: 1 });
    fireEvent.pointerMove(turntable, { clientX: 30 });
    expect(shown()).toBe(frame(4));
    fireEvent.pointerUp(turntable);
    fireEvent.pointerMove(turntable, { clientX: 90 });
    expect(shown()).toBe(frame(4));
  });

  it("turns by itself until touched", () => {
    vi.useFakeTimers();
    try {
      const { shown } = renderTurntable({ still: false });
      act(() => vi.advanceTimersByTime(140 * 2));
      expect(shown()).toBe(frame(3));
    } finally {
      vi.useRealTimers();
    }
  });

  it("stays still with reduced motion", () => {
    vi.useFakeTimers();
    try {
      const { shown } = renderTurntable({ still: true });
      act(() => vi.advanceTimersByTime(1000));
      expect(shown()).toBe(frame(1));
    } finally {
      vi.useRealTimers();
    }
  });

  it("switches between the orbit and the flat image", async () => {
    const { user } = renderTurntable();
    const modes = screen.getByRole("group", { name: "Mode d'affichage de l'œuvre" });
    expect(modes).toHaveTextContent("Vue 360°");
    await user.click(screen.getByRole("button", { name: "Image" }));
    expect(screen.getByRole("button", { name: "Image" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByRole("group", { name: /Vue sous/ })).not.toBeInTheDocument();
  });

  it("shows only the image, with no mode switch, when there is nothing to turn", () => {
    renderInApp(<ExhibitInspector3D exhibit={makeExhibit()} restoring />);
    expect(screen.queryByRole("group", { name: "Mode d'affichage de l'œuvre" })).not.toBeInTheDocument();
    expect(screen.getByText("Souvenir restauré.")).toBeInTheDocument();
  });
});
