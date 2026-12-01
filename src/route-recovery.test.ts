import { describe, expect, it, vi } from "vitest";
import { isRouteModuleError, retryRouteLoad } from "./route-recovery";

describe("route load recovery", () => {
  it.each([
    "Failed to fetch dynamically imported module: https://example.com/aluno.js",
    "error loading dynamically imported module: https://example.com/aluno.js",
    "Importing a module script failed.",
    "Loading chunk 12 failed.",
  ])("reloads the document for cached module failures: %s", async (message) => {
    const actions = { reload: vi.fn(), invalidate: vi.fn().mockResolvedValue(undefined), reset: vi.fn() };
    await retryRouteLoad(new TypeError(message), actions);
    expect(actions.reload).toHaveBeenCalledOnce();
    expect(actions.invalidate).not.toHaveBeenCalled();
    expect(actions.reset).not.toHaveBeenCalled();
  });

  it("re-runs data loaders before clearing an ordinary error", async () => {
    const order: string[] = [];
    const reload = vi.fn();
    await retryRouteLoad(new Error("Failed to fetch"), {
      reload,
      invalidate: async () => { order.push("invalidate"); },
      reset: () => { order.push("reset"); },
    });
    expect(order).toEqual(["invalidate", "reset"]);
    expect(reload).not.toHaveBeenCalled();
  });

  it("does not classify unknown or permission errors as module failures", () => {
    expect(isRouteModuleError(null)).toBe(false);
    expect(isRouteModuleError(new Error("Permission denied"))).toBe(false);
  });
});