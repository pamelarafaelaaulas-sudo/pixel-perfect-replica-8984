export function isRouteModuleError(error: unknown): boolean {
  return error instanceof Error && /failed to fetch dynamically imported module|error loading dynamically imported module|importing a module script failed|loading chunk .+ failed/i.test(error.message);
}

export async function retryRouteLoad(
  error: unknown,
  actions: { reload: () => void; invalidate: () => Promise<unknown>; reset: () => void },
): Promise<void> {
  // Browsers cache failed module imports. Invalidating query data cannot fix
  // that cache; a fresh document fetches the current deployment's module URLs.
  if (isRouteModuleError(error)) {
    actions.reload();
    return;
  }
  await actions.invalidate();
  actions.reset();
}