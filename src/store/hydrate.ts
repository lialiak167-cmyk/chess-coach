import { get } from 'idb-keyval';
import type { StoreApi, UseBoundStore } from 'zustand';

/**
 * Loads a store's saved state from IndexedDB and gates its actions until then (AUDIT: an action that fired before the
 * load finished saved a state built on the defaults, and the load then overwrote the change in memory).
 * `after(fn)` runs `fn` at once when loaded, otherwise right after the load, on top of the saved state.
 */
export function hydrate<S extends { loaded: boolean }>(
  store: UseBoundStore<StoreApi<S>>,
  key: string,
  fromSaved: (saved: Partial<S> | undefined) => Partial<S> = (saved) => saved ?? {},
) {
  const ready = get(key)
    .catch(() => undefined)
    .then((saved) => store.setState({ ...fromSaved(saved as Partial<S> | undefined), loaded: true } as Partial<S>));
  const after = (fn: () => void) => {
    if (store.getState().loaded) fn();
    else void ready.then(fn);
  };
  return { ready, after };
}
