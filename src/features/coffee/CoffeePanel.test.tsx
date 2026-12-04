// The Litha machine's screen and the link it shares with the 3D machine, in jsdom (no video plays:
// a clip that cannot play serves the drink at once, its still shown).
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { describe, expect, it, vi } from "vitest";
import { media } from "../../test/setup";
import { createCoffeeLink } from "./coffeeLink";
import CoffeePanel from "./CoffeePanel";
import { DRINKS } from "./drinks";

describe("coffee link", () => {
  it("brews, advances without notifying, then serves", () => {
    const link = createCoffeeLink();
    const fn = vi.fn();
    link.subscribe(fn);
    link.serve(); // nothing ordered: nothing served
    expect(link.get()).toEqual({ drink: null, phase: "idle", progress: 0 });
    link.brew("cappuccino");
    expect(link.get()).toMatchObject({ drink: "cappuccino", phase: "brewing", progress: 0 });
    link.advance(0.4);
    link.advance(7);
    expect(link.get().progress).toBe(1);
    expect(fn).toHaveBeenCalledTimes(1);
    link.serve();
    expect(link.get()).toMatchObject({ phase: "served", progress: 1 });
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it("has the espresso project's five drinks, the ristretto on the espresso clip stopped at 60 %", () => {
    expect(DRINKS.map((d) => d.name)).toEqual(["Espresso", "Ristretto", "Cappuccino", "Café crème", "Latte macchiato"]);
    expect(DRINKS.find((d) => d.id === "ristretto")).toMatchObject({ clip: "espresso", cap: 0.6 });
  });
});

describe("CoffeePanel", () => {
  it("shows the five drinks and the machine; a drink plays its clip and is announced", async () => {
    const link = createCoffeeLink();
    const onBack = vi.fn();
    const user = userEvent.setup();
    const { container } = render(<CoffeePanel link={link} onBack={onBack} />);
    const drinks = screen.getAllByRole("button", { pressed: false });
    expect(drinks.map((b) => b.textContent)).toEqual(expect.arrayContaining([expect.stringContaining("Espresso"), expect.stringContaining("Latte macchiato")]));
    expect(screen.getByText(/Choisissez une boisson/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Espresso/ }));
    expect(link.get()).toMatchObject({ drink: "espresso", phase: "brewing" });
    expect(screen.getByRole("button", { name: /Espresso/ })).toHaveAttribute("aria-pressed", "true");
    const clip = screen.getByTestId("litha-clip");
    expect(clip.querySelector("source")).toHaveAttribute("src", "/media/litha/espresso.webm");
    expect(screen.getByText("Préparation : Espresso.")).toBeInTheDocument();

    // the clip reaches its end: the drink is served
    act(() => {
      fireEvent.ended(clip);
    });
    expect(link.get().phase).toBe("served");
    expect(screen.getByText("Votre espresso est servi.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Revenir/ }));
    expect(onBack).toHaveBeenCalledOnce();
    const results = await axe.run(container, { rules: { "color-contrast": { enabled: false } } });
    expect(results.violations).toEqual([]);
  });

  it("orders with the keys 1 to 5", () => {
    const link = createCoffeeLink();
    render(<CoffeePanel link={link} />);
    fireEvent.keyDown(window, { code: "Digit5", key: "5" });
    expect(link.get().drink).toBe("latte-macchiato");
    expect(screen.queryByRole("button", { name: /Revenir/ })).toBeNull();
  });

  it("with reduced motion, serves at once and shows the served still instead of the clip", async () => {
    media.matches = true;
    const link = createCoffeeLink();
    render(<CoffeePanel link={link} />);
    await userEvent.setup().click(screen.getByRole("button", { name: /Ristretto/ }));
    expect(link.get()).toMatchObject({ drink: "ristretto", phase: "served" });
    expect(screen.queryByTestId("litha-clip")).toBeNull();
    expect(document.querySelector("img")).toHaveAttribute("src", "/media/litha/ristretto-servi.webp");
  });
});
