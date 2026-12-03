import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderRoute } from "../test/render";

const KEY = "musee-futur:memories";

async function openExpo() {
  const view = renderRoute("/expo-temporaire");
  await screen.findByRole("heading", { level: 1, name: /souvenirs du futur/i });
  return view;
}

describe("temporary exhibition (visitor memories)", () => {
  it("asks for a text before accepting an empty memory", async () => {
    const { user } = await openExpo();
    await user.click(screen.getByRole("button", { name: "Déposer mon souvenir" }));
    expect(screen.getByText("Écrivez votre souvenir avant de le déposer.")).toBeInTheDocument();
    expect(screen.getByText(/Aucun souvenir pour l'instant/)).toBeInTheDocument();
  });

  it("counts the characters left", async () => {
    const { user } = await openExpo();
    expect(screen.getByText("280 caractères restants")).toBeInTheDocument();
    await user.click(screen.getByLabelText("Votre souvenir"));
    await user.paste("x".repeat(279));
    expect(screen.getByText("1 caractère restant")).toBeInTheDocument();
  });

  it("exhibits, persists and removes a memory", async () => {
    const { user } = await openExpo();
    await user.type(screen.getByLabelText("Votre souvenir"), "  La fusion pour tous  ");
    await user.type(screen.getByLabelText(/Votre prénom/), "Ada");
    await user.click(screen.getByRole("button", { name: "Déposer mon souvenir" }));

    expect(screen.getByText("Votre souvenir est exposé.")).toBeInTheDocument();
    expect(screen.getByText("« La fusion pour tous »")).toBeInTheDocument();
    expect(screen.getByText(/^Ada, le/)).toBeInTheDocument();
    expect(screen.getByLabelText("Votre souvenir")).toHaveValue("");
    expect(JSON.parse(window.localStorage.getItem(KEY)!)).toHaveLength(1);

    await user.click(screen.getByRole("button", { name: "Retirer ce souvenir" }));
    expect(screen.getByText(/Aucun souvenir pour l'instant/)).toBeInTheDocument();
    expect(JSON.parse(window.localStorage.getItem(KEY)!)).toEqual([]);
  });

  it("shows stored memories, anonymous when no name was given, and skips corrupted ones", async () => {
    window.localStorage.setItem(
      KEY,
      JSON.stringify([
        { id: "1", text: "Un océan propre", createdAt: "2026-12-03T20:00:00.000Z" },
        { id: 2, text: "corrompu" },
        null,
      ]),
    );
    await openExpo();
    expect(screen.getByRole("heading", { name: "Souvenirs exposés (1)" })).toBeInTheDocument();
    expect(screen.getByText(/^Anonyme, le 3 décembre 2026/)).toBeInTheDocument();
  });

  it("ignores storage that is not a list", async () => {
    window.localStorage.setItem(KEY, JSON.stringify({ not: "a list" }));
    await openExpo();
    expect(screen.getByRole("heading", { name: "Souvenirs exposés (0)" })).toBeInTheDocument();
  });
});
