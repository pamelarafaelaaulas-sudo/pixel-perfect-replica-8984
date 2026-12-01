# src

- Query retries are set once in `src/router.tsx` (connection failures only, short backoff) because loader reads via `ensureQueryData` otherwise never retry and one dropped request blanks the page.
- Route recovery is eagerly shared by the router and root: module-import failures require document reload, ordinary data failures invalidate before reset, and slow pending loads offer reload instead of a blank screen. Keep the student-home error boundary out of lazy splitting so it remains available when its component import fails.
