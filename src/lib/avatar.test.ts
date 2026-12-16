import { expect, it } from "vitest";
import { DEFAULT_AVATAR, initialsOf, parseAvatar, randomAvatar } from "./avatar";

it("keeps valid choices, repairs unknown ones and treats empty as no avatar", () => {
  expect(parseAvatar(null)).toBeNull();
  expect(parseAvatar("x")).toBeNull();
  expect(parseAvatar({ hair: "afro", skin: "<script>", outfit: "jaleco" })).toEqual({
    ...DEFAULT_AVATAR, hair: "afro", outfit: "jaleco",
  });
});

it("draws a random avatar only from the listed options", () => {
  const a = randomAvatar(() => 0.999);
  expect(parseAvatar(a)).toEqual(a);
  expect(initialsOf("  ana clara  souza ")).toBe("AS");
});
