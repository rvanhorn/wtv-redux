import { hasFilters } from '../../../features/metadata.js';
import { matchesSearch, searchTerms, shownMode } from '../../../features/search.js';

const MATCHES_KEY = 'matching-collections';
const plural = (count, noun) => `${count} ${noun}${count === 1 ? '' : 's'}`;

/** The results of a search: which collections match, which videos match, and where the search looks. */
export function createSearchPage(context) {
  const { state } = context;

  /**
   * The collections for a query, best first: those named in it, then those with the most matching videos.
   * `listed` holds the titles that passed the search and the filters.
   */
  function matchingCollections(listed) {
    const { series } = context;
    const terms = searchTerms(state.query);
    const isNamed = (item) => matchesSearch(terms, item.title);
    const counts = new Map();
    listed.forEach((item) => {
      if (item.parentSeriesId) counts.set(item.parentSeriesId, (counts.get(item.parentSeriesId) || 0) + 1);
    });
    const countOf = (item) => counts.get(series.seriesId(item)) || 0;
    const isFiltered = hasFilters(state);
    // The personal lists hold the collections the viewer put there, which passed the same search.
    const items =
      shownMode(state) === 'catalog'
        ? context.knownSeriesItems().filter((item) => countOf(item) || (!isFiltered && isNamed(item)))
        : listed.filter((item) => item.type === 'Series');
    return {
      countOf,
      items: [...items].sort((a, b) => Number(isNamed(b)) - Number(isNamed(a)) || countOf(b) - countOf(a)),
    };
  }

  /** What the results page shows: its title, one row of collections, and the videos below it. */
  function searchLayout(listed) {
    const videos = listed.filter((item) => item.type !== 'Series');
    const { items: collections, countOf } = matchingCollections(listed);
    const query = state.query.trim();
    const isExpanded = state.expandedShelf === MATCHES_KEY;
    const subject =
      !videos.length && collections.length
        ? plural(collections.length, 'Collection')
        : videos.length
          ? plural(videos.length, 'Video')
          : 'No Videos';
    return {
      title: `${subject} for “${query}”`,
      videos,
      shelves: collections.length
        ? [
            {
              key: MATCHES_KEY,
              title: 'Collections',
              items: collections,
              layout: 'cards',
              isExpanded,
              more: {
                action: 'expand-shelf',
                label: isExpanded ? 'Show Fewer' : `Show All ${collections.length}`,
                data: { shelf: MATCHES_KEY },
                isAlwaysShown: isExpanded,
              },
              options: {
                seriesCountLabel: (item) =>
                  countOf(item) ? plural(countOf(item), 'matching video') : context.series.seriesCountLabel(item),
                hasNoSeriesYear: true,
              },
            },
          ]
        : [],
    };
  }

  /** The buttons that say where the search looks, and the same in the search field while it is empty. */
  function renderSearchScope(activeTitle) {
    const { refs } = state;
    const query = state.query.trim();
    const current = activeTitle ? 'collection' : shownMode(state);
    refs.scopes.hidden = !query;
    refs.scopeButtons.forEach((button) => {
      const { scope } = button.dataset;
      button.hidden = activeTitle ? !['collection', 'catalog'].includes(scope) : scope === 'collection';
      button.setAttribute('aria-pressed', String(scope === current));
    });
    const place = activeTitle || { library: 'My Watchlist', watched: 'Watched' }[state.mode];
    refs.searchInput.placeholder = place ? `Search ${place}…` : 'Search Titles, Series, Factions, Techniques…';
    refs.searchInput.setAttribute('aria-label', place ? `Search ${place}` : 'Search All Videos');
  }

  return { searchLayout, renderSearchScope };
}
