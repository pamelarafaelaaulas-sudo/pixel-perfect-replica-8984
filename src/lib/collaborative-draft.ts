/** Broadcasts update the visible draft, never the local save/contribution ledger. */
export type CollaborativeDraft<T extends object> = { values: T; baselines: Partial<T> };

export function createCollaborativeDraft<T extends object>(values: T): CollaborativeDraft<T> {
  return { values, baselines: {} };
}

const equal = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export function editDraft<T extends object, K extends keyof T>(
  state: CollaborativeDraft<T>, key: K, value: T[K], local: boolean,
): CollaborativeDraft<T> {
  // Do not overwrite an unsaved local edit when the advisory lock races.
  if (!local && key in state.baselines) return state;
  const baselines = { ...state.baselines };
  if (local) {
    if (!(key in baselines)) baselines[key] = state.values[key];
    if (equal(value, baselines[key])) delete baselines[key];
  }
  return { values: { ...state.values, [key]: value }, baselines };
}

export function localDraftFields<T extends object>(state: CollaborativeDraft<T>): (keyof T)[] {
  return Object.keys(state.baselines) as (keyof T)[];
}

/** A successful save clears its snapshot, retaining edits typed while the request was pending. */
export function acknowledgeDraft<T extends object>(
  state: CollaborativeDraft<T>, snapshot: CollaborativeDraft<T>,
): CollaborativeDraft<T> {
  const baselines = { ...state.baselines };
  for (const key of localDraftFields(snapshot)) {
    if (equal(state.values[key], snapshot.values[key])) delete baselines[key];
    else if (key in baselines) baselines[key] = snapshot.values[key];
  }
  return { ...state, baselines };
}

export function localAddedCharacters<T extends object>(
  state: CollaborativeDraft<T>, key: keyof T, size: (value: T[keyof T]) => number,
): number {
  const baseline = state.baselines[key];
  return baseline === undefined ? 0 : Math.max(0, size(state.values[key]) - size(baseline));
}