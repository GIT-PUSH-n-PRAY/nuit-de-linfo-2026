// The exhibit hologram when WebGL is available: relief and .glb model viewers (stubbed).
import { screen } from "@testing-library/react";
import { useEffect } from "react";
import { describe, expect, it, vi } from "vitest";
import { makeExhibit } from "../test/factories";
import { media } from "../test/setup";
import { renderInApp } from "../test/render";
import { HolographicImage3D } from "./HolographicImage3D";

vi.mock("./three/ReliefViewer", () => ({
  default: function FakeReliefViewer({ onReady }: { onReady: () => void }) {
    useEffect(onReady, [onReady]);
    return <div data-testid="relief" />;
  },
}));
vi.mock("./three/ModelViewer", () => ({
  default: function FakeModelViewer({ onReady, label }: { onReady: () => void; label: string }) {
    useEffect(onReady, [onReady]);
    return <div data-testid="model" aria-label={label} />;
  },
}));

HTMLCanvasElement.prototype.getContext = (() => ({})) as unknown as HTMLCanvasElement["getContext"];

const withModel = makeExhibit({ model: "/models/test.glb", imageAlt: "Un réacteur" });

describe("HolographicImage3D with WebGL", () => {
  it("opens in relief and switches to the 3D model and back to the image", async () => {
    const { user } = renderInApp(<HolographicImage3D exhibit={withModel} restoring={false} />);
    expect(await screen.findByTestId("relief")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Relief 3D" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText(/Glissez ou utilisez les flèches/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Modèle 3D" }));
    expect(await screen.findByTestId("model")).toHaveAttribute("aria-label", "Un réacteur");

    await user.click(screen.getByRole("button", { name: "Image" }));
    expect(screen.queryByTestId("model")).not.toBeInTheDocument();
    expect(screen.queryByTestId("relief")).not.toBeInTheDocument();
  });

  it("starts on the still image with reduced motion, relief still available", () => {
    media.matches = true;
    renderInApp(<HolographicImage3D exhibit={makeExhibit()} restoring={false} />);
    expect(screen.getByRole("button", { name: "Image" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Relief 3D" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Modèle 3D" })).not.toBeInTheDocument();
  });
});
