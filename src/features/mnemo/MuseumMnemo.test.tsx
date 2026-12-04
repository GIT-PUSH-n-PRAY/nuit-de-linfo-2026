// /casino inside the museum: the 3D museum seated at MNÉMO's table, or the casino's 2D pages.
import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderInApp } from "../../test/render";
import { MNEMO_STATION } from "../../three/museumPlan";
import { Component as MuseumMnemo } from "./MuseumMnemo";

vi.mock("../../components/MuseumExperience", () => ({
  default: function FakeMuseum({ startStation }: { startStation?: string }) {
    return <p>musée 3D, assis à {startStation}</p>;
  },
}));
vi.mock("./MnemoApp", () => ({
  default: function FakeCasino({ host }: { host: { embedded: boolean } }) {
    return <p>pages du casino{host.embedded ? ", dans le musée" : ""}</p>;
  },
}));

// this browser "has" WebGL (hasWebGL() caches its first answer for the whole file)
HTMLCanvasElement.prototype.getContext = (() => ({})) as unknown as HTMLCanvasElement["getContext"];

describe("/casino in the museum", () => {
  it("seats the visitor at MNÉMO's table in the 3D museum", async () => {
    renderInApp(<MuseumMnemo />, "/casino");
    expect(await screen.findByText(`musée 3D, assis à ${MNEMO_STATION.id}`)).toBeInTheDocument();
  });

  it.each([
    ["the casino's other pages", "/casino/carnet"],
    ["?vue=2d", "/casino?vue=2d"],
  ])("shows the 2D casino for %s", (_label, url) => {
    renderInApp(<MuseumMnemo />, url);
    expect(screen.getByText("pages du casino, dans le musée")).toBeInTheDocument();
  });

  it("shows the 2D casino when the museum's 2D view is on", () => {
    document.documentElement.classList.add("view-2d");
    renderInApp(<MuseumMnemo />, "/casino");
    expect(screen.getByText("pages du casino, dans le musée")).toBeInTheDocument();
  });
});
