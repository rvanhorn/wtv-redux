import { isWatched, matchingStoreKey, readStore, snapshotItem, writeStore } from '../storage/storage.js';

export function toggleWatched(state, item, { renderCatalog, showToast }) {
  const store = readStore();
  const key = matchingStoreKey(store.watched, item);
  const previous = key ? store.watched[key] : null;
  if (key) delete store.watched[key];
  else
    store.watched[item.id] = {
      title: item.title,
      href: item.href,
      watchedAt: Date.now(),
      snapshot: snapshotItem(item),
    };
  if (!writeStore(state, store, showToast)) return;
  renderCatalog({ preserveScroll: true });
  showToast(key ? 'Removed from Watched' : 'Marked as watched', () => {
    const latest = readStore();
    if (previous) latest.watched[key] = previous;
    else delete latest.watched[item.id];
    if (!writeStore(state, latest, showToast)) return;
    renderCatalog({ preserveScroll: true });
    showToast('Change undone');
  });
}

export { isWatched };
