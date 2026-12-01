import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";
import { RouteLoadError, RouteLoadPending } from "./components/route-load-state";

export const getRouter = () => {
  // Loader reads (ensureQueryData) do not retry by default, so one dropped
  // request would replace the whole page with the error screen. Retry only
  // connection failures; real answers from the backend (RLS, validation) fail fast.
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: (failureCount, error) =>
          failureCount < 3 && /failed to fetch|networkerror|load failed|network request failed/i.test(error.message),
        retryDelay: (attempt) => Math.min(500 * 2 ** attempt, 3000),
      },
    },
  });

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
    defaultErrorComponent: RouteLoadError,
    defaultPendingComponent: RouteLoadPending,
  });

  return router;
};
