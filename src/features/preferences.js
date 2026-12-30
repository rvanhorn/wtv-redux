import { defaultStore } from '../constants.js';
import { readStore, writeStore } from '../storage/storage.js';
import { applyAccent } from './accent.js';

const displayPreferences = ({ sort, view, showHero, accent, collectionSort, loadingScreen }) => ({
  sort,
  view,
  showHero,
  accent,
  collectionSort,
  loadingScreen,
});

/** Show the stored display preferences in the running app. The caller renders the catalog. */
export function usePreferences(state, prefs) {
  Object.assign(state, displayPreferences(prefs));
  applyAccent(state.refs.app, state.accent);
}

function replaceDisplay(state, prefs, { renderCatalog, showToast }) {
  const store = readStore();
  Object.assign(store.prefs, displayPreferences(prefs));
  if (!writeStore(state, store, showToast)) return false;
  usePreferences(state, prefs);
  renderCatalog({ preserveScroll: true });
  return true;
}

/** Put every display setting back to its default. The lists stay as they are. */
export function resetDisplay(state, handlers) {
  const before = readStore().prefs;
  if (!replaceDisplay(state, defaultStore.prefs, handlers)) return;
  handlers.showToast('Display settings are back to their defaults', () => {
    if (replaceDisplay(state, before, handlers)) handlers.showToast('Change undone');
  });
}
