// The exhibit inspector when WebGL is available: 3D model (with hotspots) and holographic relief,
// both viewers stubbed. What is tested is the mode switch and the hotspot panel around them.
import { act, screen } from "@testing-library/react";
import { useEffect } from "react";
import { describe, expect, it, vi } from "vitest";
import { makeExhibit } from "../test/factories";
import { media } from "../test/setup";
import { renderInApp } from "../test/render";
import { ExhibitInspector3D } from "./ExhibitInspector3D";

interface InspectorProps {
  active: number | null;
  onHotspot: (i: number) => void;
  onReady: () => void;
}

const model = vi.hoisted(() => ({ props: null as unknown as InspectorProps }));

vi.mock("./three/HolographicImage3D", () => ({
  default: function FakeHolographicImage3D({ onReady }: { onReady: () => void }) {
    useEffect(onReady, [onReady]);
    return <div data-testid="relief" />;
  },
}));
vi.mock("./three/ModelInspector", () => ({
  default: function FakeModelInspector(props: InspectorProps) {
    model.props = props;
    const { onReady } = props;
    useEffect(onReady, [onReady]);
    return <div data-testid="model" />;
  },
}));

HTMLCanvasElement.prototype.getContext = (() => ({})) as unknown as HTMLCanvasElement["getContext"];

const withModel = makeExhibit({
  model3d: "/models/test.glb",
  imageAlt: "Un réacteur",
  hotspots: [
    { x: 0, y: 0.3, z: 0, label: "Chambre", text: "Le plasma tourne ici." },
    { x: 0.2, y: 0, z: 0, label: "Aimants", text: "Ils confinent le plasma." },
  ],
});

describe("ExhibitInspector3D with WebGL", () => {
  it("opens on the 3D model when there is one", async () => {
    renderInApp(<ExhibitInspector3D exhibit={withModel} restoring={false} />);
    expect(await screen.findByTestId("model")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Modèle en trois dimensions : Un réacteur" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Modèle 3D" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText(/molette ou pincement pour zoomer/)).toBeInTheDocument();
  });

  it("examines hotspots from the list and from the model", async () => {
    const { user } = renderInApp(<ExhibitInspector3D exhibit={withModel} restoring={false} />);
    await screen.findByTestId("model");
    expect(screen.getByText(/Choisissez un point/)).toBeInTheDocument();

    const chambre = screen.getByRole("button", { name: /Chambre/ });
    await user.click(chambre);
    expect(chambre).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("Le plasma tourne ici.")).toBeInTheDocument();
    expect(model.props.active).toBe(0);

    await user.click(chambre);
    expect(chambre).toHaveAttribute("aria-pressed", "false");

    act(() => model.props.onHotspot(1));
    expect(screen.getByText("Ils confinent le plasma.")).toBeInTheDocument();
    act(() => model.props.onHotspot(-1));
    expect(screen.getByText(/Choisissez un point/)).toBeInTheDocument();
  });

  it("switches to the relief and to the image, hiding the hotspots", async () => {
    const { user } = renderInApp(<ExhibitInspector3D exhibit={withModel} restoring={false} />);
    await screen.findByTestId("model");

    await user.click(screen.getByRole("button", { name: "Relief holographique" }));
    expect(await screen.findByTestId("relief")).toBeInTheDocument();
    expect(screen.queryByText("Points d'intérêt")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Image" }));
    expect(screen.queryByTestId("relief")).not.toBeInTheDocument();
    expect(screen.queryByTestId("model")).not.toBeInTheDocument();
  });

  it("opens a picture in relief, or on the still image with reduced motion", async () => {
    const { unmount } = renderInApp(<ExhibitInspector3D exhibit={makeExhibit()} restoring={false} />);
    expect(await screen.findByTestId("relief")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Modèle 3D" })).not.toBeInTheDocument();
    unmount();

    media.matches = true;
    renderInApp(<ExhibitInspector3D exhibit={makeExhibit()} restoring={false} />);
    expect(screen.getByRole("button", { name: "Image" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Relief holographique" })).toBeInTheDocument();
  });
});
