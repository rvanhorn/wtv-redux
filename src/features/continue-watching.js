import { isWatched, matchingStoreKey, readStore, writeStore } from '../storage/storage.js';
import { collectionSections, episodeTitle, nextUnwatched, watchedCount } from './collection-parts.js';

const OPENED_LIMIT = 50;

/** Remember that the viewer opened a video. Only the latest are kept. */
export function rememberOpened(state, item) {
  const store = readStore();
  const key = matchingStoreKey(store.opened, item);
  if (key) delete store.opened[key];
  store.opened[item.id] = { title: item.title, href: item.href, openedAt: Date.now() };
  const latest = Object.entries(store.opened).sort(([, a], [, b]) => Number(b.openedAt) - Number(a.openedAt));
  store.opened = Object.fromEntries(latest.slice(0, OPENED_LIMIT));
  writeStore(state, store);
}

/** Forget every opened video. Watched marks stay. Returns whether the change was saved. */
export function clearOpened(state, showToast) {
  return writeStore(state, { ...readStore(), opened: {} }, showToast);
}

const openedAt = (item, store) => Number(store.opened[matchingStoreKey(store.opened, item)]?.openedAt || 0);
const watchedAt = (item, store) => Number(store.watched[matchingStoreKey(store.watched, item)]?.watchedAt || 0);
const latestOf = (items, timeOf) => items.reduce((best, item) => (timeOf(item) > timeOf(best) ? item : best), items[0]);

function continueCollection(items, title, store) {
  const isDone = (item) => isWatched(store, item) || item.progress >= 100;
  const sections = collectionSections(items, title);
  const stories = sections.filter((section) => section.isStory);
  const ordered = (stories.length ? stories : sections).flatMap((section) => section.items);
  const opened = latestOf(items, (item) => openedAt(item, store));
  const lastOpened = openedAt(opened, store);
  const lastWatched = Math.max(...items.map((item) => watchedAt(item, store)));
  const isOpenedUnfinished = lastOpened > 0 && !isDone(opened);
  const item =
    (isOpenedUnfinished && lastOpened >= lastWatched && opened) ||
    ordered.find((candidate) => candidate.progress > 0 && !isDone(candidate)) ||
    (ordered.some(isDone) && nextUnwatched(ordered, store)) ||
    (isOpenedUnfinished && opened);
  if (!item) return null;
  const isInOrder = ordered.length > 1 && ordered.includes(item);
  return {
    item,
    title: stories.some((section) => section.items.includes(item)) ? episodeTitle(item) : item.title,
    collection: title,
    part: stories.length > 1 ? stories.find((section) => section.items.includes(item))?.title || '' : '',
    steps: isInOrder ? { done: watchedCount(ordered, store), total: ordered.length } : null,
    at: Math.max(lastOpened, lastWatched),
  };
}

/**
 * The video to watch next in each collection the viewer started, latest first. A video counts as
 * started once the viewer opened it here, marked it watched, or played part of it on the site.
 * The site reports no position to this app, so an opened video stays until it is marked watched.
 *
 * @param {Map<string, object>} collections The known collections by their ids. One that is marked watched itself is done.
 */
export function continueWatching(videos, store, collections) {
  const groups = new Map();
  for (const video of videos) {
    const key = video.parentSeriesId || video.id;
    if (groups.has(key)) groups.get(key).push(video);
    else groups.set(key, [video]);
  }
  const placeOf = (item) => item.position ?? Number.MAX_SAFE_INTEGER;
  return [...groups]
    .filter(([id, items]) => {
      if (collections.has(id) && isWatched(store, collections.get(id))) return false;
      return items.some((item) => item.progress > 0 || isWatched(store, item) || matchingStoreKey(store.opened, item));
    })
    .map(([id, items]) => {
      const ordered = [...items].sort((a, b) => placeOf(a) - placeOf(b) || a.order - b.order);
      return continueCollection(ordered, collections.get(id)?.title || '', store);
    })
    .filter(Boolean)
    .sort((a, b) => b.at - a.at);
}
