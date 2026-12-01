# src

- Query retries are set once in `src/router.tsx` (connection failures only, short backoff) because loader reads via `ensureQueryData` otherwise never retry and one dropped request blanks the page.
