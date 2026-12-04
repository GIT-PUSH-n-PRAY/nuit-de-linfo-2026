// Andon drill: the line is stopped on purpose, to rehearse how the team sees a red main and
// restarts it. Removed by the next commit.
import { expect, it } from "vitest";

it("andon drill: the line is stopped on purpose", () => {
  expect("stopped").toBe("running");
});
