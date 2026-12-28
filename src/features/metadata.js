import { ALL_TITLES } from '../constants.js';
import { dedupeStrings } from '../utils/text.js';
import { makeElement } from '../utils/dom.js';
import { isSearching, matchesSearch, searchTerms } from './search.js';

export function renderMetadata(container, parts) {
  const values = dedupeStrings(parts.filter((value) => value !== null && value !== undefined && value !== ''));
  const signature = values.join('|');
  if (container.dataset.signature === signature) return;
  container.replaceChildren(...values.map((value) => makeElement('span', '', value)));
  container.dataset.signature = signature;
}

/** Whether the viewer narrowed the list with a menu, a search aside. */
export function hasFilters(state) {
  return state.category !== ALL_TITLES || state.year !== 'all' || state.status !== 'all' || state.season !== 'all';
}

export function filterItems(state, items, store, options, ignoreCategory = false) {
  const terms = searchTerms(state.query);
  const isSearch = isSearching(state);
  const filtered = items.filter((item) => {
    if (state.mode === 'library' && !options.isSaved(store, item)) return false;
    if (state.mode === 'watched' && !options.isWatched(store, item)) return false;
    if (
      !ignoreCategory &&
      state.category !== options.allTitles &&
      !(item.categories || [item.category]).includes(state.category)
    )
      return false;
    // A search looks through videos and collections alike, and its page has no control for the type.
    if (!isSearch && state.type !== 'all' && item.type !== state.type) return false;
    if (state.year !== 'all' && String(item.year) !== state.year) return false;
    if (state.status === 'unwatched' && options.isWatched(store, item)) return false;
    if (state.status === 'watched' && !options.isWatched(store, item)) return false;
    if (state.status === 'progress' && !(item.progress > 0 && item.progress < 100)) return false;
    if (!terms.length) return true;
    const haystack = [
      item.title,
      item.description,
      item.series,
      item.type,
      item.year,
      item.episodeLabel,
      ...(item.categories || []),
      ...(item.keywords || []),
      item.ageRating,
    ]
      .filter(Boolean)
      .join(' ');
    return matchesSearch(terms, haystack);
  });
  // A title that holds every word of the search is a better answer than one that only mentions them.
  const isNamed = new Map(isSearch ? filtered.map((item) => [item, matchesSearch(terms, item.title)]) : []);
  // Inside a collection the order of its own page counts. A video that page has not listed yet goes last.
  const placeOf = (item) => (state.activeSeriesId ? (item.position ?? Number.MAX_SAFE_INTEGER) : item.order);
  const compare = (a, b) =>
    (state.category === options.allTitles
      ? placeOf(a) - placeOf(b) || a.order - b.order
      : (a.collectionPositions?.[state.category] ?? a.order) - (b.collectionPositions?.[state.category] ?? b.order)) ||
    a.title.localeCompare(b.title);
  return filtered.sort((a, b) => {
    if (state.sort === 'alphabetical') return a.title.localeCompare(b.title, undefined, { numeric: true });
    if (state.sort === 'year') return (b.year || 0) - (a.year || 0) || compare(a, b);
    if (state.sort === 'duration')
      return (
        (options.durationSeconds(a.duration) ?? Infinity) - (options.durationSeconds(b.duration) ?? Infinity) ||
        compare(a, b)
      );
    if (state.sort === 'category') return a.category.localeCompare(b.category) || a.title.localeCompare(b.title);
    if (state.sort === 'saved') return options.savedAt(store, b) - options.savedAt(store, a) || compare(a, b);
    if (state.sort === 'unwatched')
      return Number(options.isWatched(store, a)) - Number(options.isWatched(store, b)) || compare(a, b);
    return Number(isNamed.get(b) || false) - Number(isNamed.get(a) || false) || compare(a, b);
  });
}
