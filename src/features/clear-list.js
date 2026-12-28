import { readStore, writeStore } from '../storage/storage.js';

const LIST_NAMES = { saved: 'Watchlist', watched: 'Watched', opened: 'Continue Watching' };

/** Empty one list of the store. Undo brings its entries back beside any that were added since. */
export function clearList(state, bucket, { renderCatalog, showToast }) {
  const name = LIST_NAMES[bucket];
  if (!name) return;
  const store = readStore();
  const removed = store[bucket];
  if (!writeStore(state, { ...store, [bucket]: {} }, showToast)) return;
  renderCatalog({ preserveScroll: true });
  showToast(`${name} cleared`, () => {
    const latest = readStore();
    if (!writeStore(state, { ...latest, [bucket]: { ...removed, ...latest[bucket] } }, showToast)) return;
    renderCatalog({ preserveScroll: true });
    showToast(`${name} restored`);
  });
}
