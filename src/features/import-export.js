import {
  fieldText,
  portableHref,
  portableImage,
  dateValue,
  durationSeconds,
  stableItemId,
  yearValue,
  isExcludedSeriesId,
} from '../utils/url.js';
import { sourceKeywords } from '../api/normalize.js';
import { COLLECTION_SORTS } from '../constants.js';
import { makeElement } from '../utils/dom.js';
import { actionButton } from '../components/icons.js';
import { isAccentId } from './accent.js';
import { isLoadingScreen } from './loading-screens.js';
import { usePreferences } from './preferences.js';
import { matchingStoreKey, readStore, writeStore } from '../storage/storage.js';

const BACKUP_FORMAT = 'whtv-redux';
const LEGACY_BACKUP_FORMAT = 'whtv-better-ui';

export function validateBackup(data) {
  if (
    !data ||
    typeof data !== 'object' ||
    Array.isArray(data) ||
    (data.format && ![BACKUP_FORMAT, LEGACY_BACKUP_FORMAT].includes(data.format)) ||
    ![1, 2].includes(data.version)
  )
    throw new Error('This is not a supported Warhammer TV list backup.');
  if (
    !data.saved ||
    !data.watched ||
    Array.isArray(data.saved) ||
    Array.isArray(data.watched) ||
    typeof data.saved !== 'object' ||
    typeof data.watched !== 'object'
  )
    throw new Error('The backup must contain saved and watched lists.');
  const result = { saved: Object.create(null), watched: Object.create(null), prefs: {}, skipped: 0 };
  let count = 0;
  for (const bucket of ['saved', 'watched'])
    for (const [key, entry] of Object.entries(data[bucket])) {
      if (++count > 10000) throw new Error('The backup exceeds 10,000 entries.');
      if (['__proto__', 'prototype', 'constructor'].includes(key) || !entry || typeof entry !== 'object') {
        result.skipped += 1;
        continue;
      }
      const href = portableHref(entry.href);
      const title = fieldText(entry.title, 500);
      if (!href || !title) {
        result.skipped += 1;
        continue;
      }
      const id = stableItemId(href, title);
      const snapshot = entry.snapshot && typeof entry.snapshot === 'object' ? entry.snapshot : {};
      const item = {
        id,
        href,
        title,
        type: href.includes('/series/') ? 'Series' : 'Episode',
        image: portableImage(snapshot.image),
        description: fieldText(snapshot.description),
        year: yearValue(snapshot.year),
        duration: fieldText(snapshot.duration, 40),
        categories: sourceKeywords(snapshot.categories).slice(0, 30),
        keywords: sourceKeywords(snapshot.keywords),
        episodeLabel: fieldText(snapshot.episodeLabel, 100),
        seasonLabel: fieldText(snapshot.seasonLabel, 100),
        series: fieldText(snapshot.series, 500),
        sourceId: /^\d{1,12}$/.test(String(snapshot.sourceId)) ? String(snapshot.sourceId) : '',
        parentSeriesId:
          /^\d{1,12}$/.test(String(snapshot.parentSeriesId)) && !isExcludedSeriesId(snapshot.parentSeriesId)
            ? String(snapshot.parentSeriesId)
            : '',
        seriesHref: portableHref(snapshot.seriesHref),
        ageRating: fieldText(snapshot.ageRating, 80),
        durationApproximate: snapshot.durationApproximate === true,
        releaseDate: dateValue(snapshot.releaseDate),
      };
      item.category = item.categories[0] || 'Library';
      if (!durationSeconds(item.duration)) item.duration = '';
      const stamp = bucket === 'saved' ? 'savedAt' : 'watchedAt';
      const timestamp = Number(entry[stamp]);
      result[bucket][id] = {
        title,
        href,
        [stamp]:
          Number.isFinite(timestamp) && timestamp >= 0 && timestamp <= Date.now() + 86400000 ? timestamp : Date.now(),
        snapshot: item,
      };
    }
  const prefs = data.prefs || {};
  if (['grid', 'list', 'compact'].includes(prefs.view)) result.prefs.view = prefs.view;
  if (['recommended', 'alphabetical', 'year', 'duration', 'saved', 'unwatched', 'category'].includes(prefs.sort))
    result.prefs.sort = prefs.sort;
  if (typeof prefs.showHero === 'boolean') result.prefs.showHero = prefs.showHero;
  if (isAccentId(prefs.accent)) result.prefs.accent = prefs.accent;
  if (COLLECTION_SORTS.includes(prefs.collectionSort)) result.prefs.collectionSort = prefs.collectionSort;
  if (isLoadingScreen(prefs.loadingScreen)) result.prefs.loadingScreen = prefs.loadingScreen;
  return result;
}

const sizeOf = (bucket) => Object.keys(bucket).length;
const titleCount = (count, list) => `${count} ${list} ${count === 1 ? 'title' : 'titles'}`;

/** What a backup holds, in words. */
function contentsText({ saved, watched, prefs }) {
  const lists = [titleCount(sizeOf(saved), 'Watchlist'), titleCount(sizeOf(watched), 'Watched')];
  return sizeOf(prefs) ? `${lists.join(', ')}, and your display settings` : lists.join(' and ');
}

const skippedText = ({ skipped }) =>
  skipped ? `. ${skipped} damaged ${skipped === 1 ? 'entry was' : 'entries were'} left out` : '';

export function exportData(state, { showToast }) {
  try {
    const clean = validateBackup({ version: 2, ...readStore() });
    const data = {
      format: BACKUP_FORMAT,
      version: 2,
      exportedAt: new Date().toISOString(),
      saved: clean.saved,
      watched: clean.watched,
      prefs: clean.prefs,
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = makeElement('a');
    link.href = url;
    link.download = 'WarhammerTV-lists.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`Saved a backup with ${contentsText(clean)}${skippedText(clean)}`);
  } catch {
    showToast('The lists could not be exported. No data was changed.');
  }
}

/** Read a chosen backup and show in `area` what it holds, or what is wrong with it. Nothing is stored yet. */
export async function readImportFile(state, file, area) {
  if (!file) return;
  state.pendingImport = null;
  const message = makeElement('p');
  try {
    if (file.size > 5 * 1024 * 1024) throw new Error('Choose a JSON backup smaller than 5 MB.');
    let data;
    try {
      data = JSON.parse(await file.text());
    } catch {
      throw new Error('The file is not valid JSON.');
    }
    const clean = validateBackup(data);
    state.pendingImport = clean;
    const change = sizeOf(clean.prefs) ? ' Your display settings change to those in the file.' : '';
    message.textContent = `${file.name} holds ${contentsText(clean)}${skippedText(clean)}. Nothing in your lists is removed.${change}`;
    const actions = makeElement('div', 'whtv-actions');
    actions.append(
      actionButton('confirm-import', 'Add to My Lists', 'check', 'whtv-button whtv-primary'),
      actionButton('cancel-import', 'Cancel'),
    );
    area.replaceChildren(message, actions);
  } catch (error) {
    message.setAttribute('role', 'alert');
    message.textContent = `${file.name} was not added. ${error.message}`;
    area.replaceChildren(message);
  }
  area.dataset.failed = String(!state.pendingImport);
  area.hidden = false;
}

export function applyImport(state, { renderCatalog, showToast }) {
  const data = state.pendingImport;
  if (!data) return false;
  const before = readStore();
  const store = readStore();
  const added = { saved: 0, watched: 0 };
  for (const bucket of ['saved', 'watched'])
    for (const [id, entry] of Object.entries(data[bucket])) {
      const key = matchingStoreKey(store[bucket], entry.snapshot);
      const old = key ? store[bucket][key] : null;
      if (!old) added[bucket] += 1;
      const stamp = bucket === 'saved' ? 'savedAt' : 'watchedAt';
      if (!old || Number(entry[stamp]) >= Number(old[stamp] || 0)) {
        if (key && key !== id) delete store[bucket][key];
        store[bucket][id] = entry;
      }
    }
  Object.assign(store.prefs, data.prefs);
  if (!writeStore(state, store, showToast)) return false;
  state.pendingImport = null;
  usePreferences(state, store.prefs);
  renderCatalog({ preserveScroll: true });
  const message =
    added.saved || added.watched
      ? `Added ${titleCount(added.saved, 'Watchlist')} and ${titleCount(added.watched, 'Watched')}`
      : 'Your lists already held every title in the file';
  showToast(message, () => {
    const { saved, watched, prefs } = before;
    if (!writeStore(state, { ...readStore(), saved, watched, prefs }, showToast)) return;
    usePreferences(state, prefs);
    renderCatalog({ preserveScroll: true });
    showToast('Change undone');
  });
  return true;
}
