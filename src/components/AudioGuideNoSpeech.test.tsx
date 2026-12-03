// Audio guide in a browser without speech synthesis (jsdom's default).
import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { makeExhibit } from "../test/factories";
import { renderInApp } from "../test/render";
import { AudioGuide } from "./AudioGuide";

describe("AudioGuide without speech synthesis", () => {
  it("explains that the story is written below when the mp3 is missing", () => {
    const { container } = renderInApp(<AudioGuide exhibit={makeExhibit()} />);
    fireEvent.error(container.querySelector("audio")!);
    expect(screen.getByText(/ne peut pas lire le texte à voix haute/)).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
