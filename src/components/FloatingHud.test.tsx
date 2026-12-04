// The floating HUD: navigation menu, "Vue 2D" switch and the display-settings panel.
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { a11yStore } from "../context/a11yStore";
import { renderRoute } from "../test/render";

const html = document.documentElement;

async function openPage() {
  const view = renderRoute("/a-propos");
  await screen.findByRole("heading", { level: 1 });
  return view;
}

async function openSettings() {
  const view = await openPage();
  await view.user.click(screen.getByRole("button", { name: /Affichage/ }));
  return view;
}

afterEach(() => a11yStore.reset());

describe("display settings panel", () => {
  it("opens and closes from its button", async () => {
    const { user } = await openSettings();
    const button = screen.getByRole("button", { name: /Affichage/ });
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("heading", { name: "Le musée à votre façon" })).toBeVisible();
    await user.click(button);
    expect(button).toHaveAttribute("aria-expanded", "false");
  });

  it.each([
    ["Lecture facilitée", "easy-reading"],
    ["Contraste élevé", "contrast-high"],
    ["Réduire les animations", "reduce-motion"],
    ["Vue 2D éditoriale", "view-2d"],
  ])("“%s” toggles the .%s class on <html>", async (label, cls) => {
    const { user } = await openSettings();
    const box = screen.getByRole("checkbox", { name: new RegExp(label) });
    await user.click(box);
    expect(box).toBeChecked();
    expect(html).toHaveClass(cls);
    await user.click(box);
    expect(html).not.toHaveClass(cls);
  });

  it("changes the text size and resets everything", async () => {
    const { user } = await openSettings();
    await user.click(screen.getByRole("radio", { name: "Très grand" }));
    expect(html.dataset.textSize).toBe("2");
    await user.click(screen.getByRole("checkbox", { name: /Contraste élevé/ }));

    await user.click(screen.getByRole("button", { name: "Rétablir l'affichage par défaut" }));
    expect(html.dataset.textSize).toBe("0");
    expect(html).not.toHaveClass("contrast-high");
    expect(screen.getByRole("radio", { name: "Normal" })).toBeChecked();
  });

  it("closes on Escape and gives focus back to its button", async () => {
    const { user } = await openSettings();
    await user.keyboard("{Escape}");
    const button = screen.getByRole("button", { name: /Affichage/ });
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(button).toHaveFocus();
  });

  it("closes on a click outside, but not on a click inside", async () => {
    await openSettings();
    const button = screen.getByRole("button", { name: /Affichage/ });
    fireEvent.mouseDown(screen.getByRole("heading", { name: "Le musée à votre façon" }));
    expect(button).toHaveAttribute("aria-expanded", "true");
    fireEvent.mouseDown(document.body);
    expect(button).toHaveAttribute("aria-expanded", "false");
  });
});

describe("HUD", () => {
  it("switches the 2D view from its own button, in sync with the settings", async () => {
    const { user } = await openPage();
    const button = screen.getByRole("button", { name: "Vue 2D" });
    await user.click(button);
    expect(button).toHaveAttribute("aria-pressed", "true");
    expect(html).toHaveClass("view-2d");
    expect(a11yStore.get().view2d).toBe(true);
  });

  it("opens the menu, which closes itself after navigating", async () => {
    const { user, router } = await openPage();
    const menu = screen.getByRole("button", { name: "Menu" });
    await user.click(menu);
    expect(menu).toHaveAttribute("aria-expanded", "true");

    const links = screen.getAllByRole("link", { name: "Les salles" });
    await user.click(links[links.length - 1]!);
    // pages load their code on first visit: navigation completes once it has arrived
    await waitFor(() => expect(router.state.location.pathname).toBe("/salles"));
    await waitFor(() => expect(screen.getByRole("button", { name: "Menu" })).toHaveAttribute("aria-expanded", "false"));
  });

  it("toggles the 2D view from inside the menu", async () => {
    const { user } = await openPage();
    await user.click(screen.getByRole("button", { name: "Menu" }));
    const inMenu = screen.getAllByRole("button", { name: /^Vue 2D/ }).at(-1)!;
    await user.click(inMenu);
    expect(html).toHaveClass("view-2d");
    expect(screen.getAllByRole("button", { name: /Vue 2D \(activée\)/ })).toHaveLength(1);
  });
});
