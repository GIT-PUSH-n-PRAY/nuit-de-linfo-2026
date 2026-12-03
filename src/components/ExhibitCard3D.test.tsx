import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { exhibits } from "../lib/exhibits";
import { media } from "../test/setup";
import { renderInApp } from "../test/render";
import { ExhibitCard3D } from "./ExhibitCard3D";

const exhibit = exhibits[0]!;

function renderCard(headingLevel?: 2 | 3) {
  const view = renderInApp(<ExhibitCard3D exhibit={exhibit} headingLevel={headingLevel} />);
  const card = view.container.querySelector("article")!;
  vi.spyOn(card, "getBoundingClientRect").mockReturnValue({ left: 0, top: 0, width: 100, height: 50 } as DOMRect);
  return { ...view, card };
}

describe("ExhibitCard3D", () => {
  it("is one link to the exhibit, faded until visited", () => {
    renderCard();
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(exhibit.title);
    expect(screen.getByRole("link", { name: exhibit.title })).toHaveAttribute("href", `/expo/${exhibit.id}`);
    expect(screen.getByText("Souvenir effacé")).toBeInTheDocument();
  });

  it("is restored once visited, with the requested heading level", () => {
    window.localStorage.setItem("musee-futur:visited", JSON.stringify([exhibit.id]));
    renderCard(3);
    expect(screen.getByRole("heading", { level: 3 })).toBeInTheDocument();
    expect(screen.queryByText("Souvenir effacé")).not.toBeInTheDocument();
  });

  it("tilts towards the mouse and settles when it leaves", () => {
    const { card } = renderCard();
    fireEvent.pointerMove(card, { pointerType: "mouse", clientX: 100, clientY: 0 });
    expect(card).toHaveClass("is-tilting");
    expect(card.style.getPropertyValue("--ry")).toBe("6deg");
    expect(card.style.getPropertyValue("--rx")).toBe("4.5deg");
    expect(card.style.getPropertyValue("--mx")).toBe("100%");

    fireEvent.pointerLeave(card);
    expect(card).not.toHaveClass("is-tilting");
    expect(card.style.getPropertyValue("--ry")).toBe("0deg");
  });

  it.each([
    ["touch input", "touch", false],
    ["reduced motion", "mouse", true],
  ])("does not tilt with %s", (_label, pointerType, reduced) => {
    media.matches = reduced;
    const { card } = renderCard();
    fireEvent.pointerMove(card, { pointerType, clientX: 100, clientY: 0 });
    expect(card).not.toHaveClass("is-tilting");
  });
});
