import { isWatched, matchingStoreKey } from '../state/store.js';

const NAMED_EPISODE = /^(?:Episode\s+)?(\d{1,3})\s*[-–—:]\s*(\S.*)$/i;
const PLAIN_EPISODE = /^Episode\s+(\d{1,3})$/i;
const DEFAULT_PART = 'Episodes';
const UNKNOWN_PART = 'More Videos';

/**
 * The number and name of an episode whose title starts with its number, such as "3 - Trail of Blood",
 * "Episode 1: Hunter", or "Episode 1". A soundtrack puts its own name first: "Penitence | Episode 1 – Covenant".
 */
export function episodeOf(item) {
  const title = item.title.split('|').pop().trim();
  const named = title.match(NAMED_EPISODE);
  if (named) return { number: Number(named[1]), name: named[2] };
  const plain = title.match(PLAIN_EPISODE);
  return plain ? { number: Number(plain[1]), name: '' } : null;
}

/** An episode's title with its number first, such as "3. Trail of Blood". */
export function episodeTitle(item) {
  const episode = episodeOf(item);
  if (!episode) return item.title;
  return episode.name ? `${episode.number}. ${episode.name}` : `Episode ${episode.number}`;
}

function partTitle(part, collectionTitle) {
  const prefix = `${collectionTitle}: `;
  return part.startsWith(prefix) ? part.slice(prefix.length) : part;
}

/** Where a video goes whose part is not known yet, such as one the homepage lists before its collection does. */
function fallbackPart(titles) {
  const named = [...new Set(titles.filter(Boolean))];
  if (named.length < 2) return named[0] || DEFAULT_PART;
  return named.includes(DEFAULT_PART) ? DEFAULT_PART : UNKNOWN_PART;
}

/**
 * Divide a collection's videos into the parts the site names. A part is a story when at least half
 * of its titles are numbered; its episodes then run upward from the first, and its other videos,
 * such as a Final Cut or a short film, move to a last section of their own.
 *
 * @returns {{ title: string, items: object[], isStory: boolean, isExtra?: boolean }[]}
 */
export function collectionSections(items, collectionTitle) {
  const parts = new Map();
  const titleOf = (item) => partTitle(item.part || '', collectionTitle);
  const fallback = fallbackPart(items.map(titleOf));
  for (const item of items) {
    const title = titleOf(item) || fallback;
    if (parts.has(title)) parts.get(title).push(item);
    else parts.set(title, [item]);
  }
  const extras = [];
  const sections = [...parts].map(([title, partItems]) => {
    const episodes = partItems.filter(episodeOf);
    if (episodes.length < 2 || episodes.length * 2 < partItems.length)
      return { title, items: partItems, isStory: false };
    extras.push(...partItems.filter((item) => !episodeOf(item)));
    return { title, items: episodes.sort((a, b) => episodeOf(a).number - episodeOf(b).number), isStory: true };
  });
  if (extras.length)
    sections.push({ title: `Also in ${collectionTitle}`, items: extras, isStory: false, isExtra: true });
  return sections;
}

function isFinished(item, store) {
  return isWatched(store, item) || item.progress >= 100;
}

/** How many videos are done: marked watched here, or played to the end on the site. */
export function watchedCount(items, store) {
  return items.filter((item) => isFinished(item, store)).length;
}

/** The next video to watch: the first unfinished one after the latest finished one, or else the first unfinished one. */
export function nextUnwatched(items, store) {
  let latest = null;
  items.forEach((item, index) => {
    if (!isFinished(item, store)) return;
    const watchedAt = Number(store.watched[matchingStoreKey(store.watched, item)]?.watchedAt || 0);
    if (!latest || watchedAt >= latest.watchedAt) latest = { index, watchedAt };
  });
  const unfinished = (item) => !isFinished(item, store);
  return items.slice(latest ? latest.index + 1 : 0).find(unfinished) || items.find(unfinished) || null;
}
