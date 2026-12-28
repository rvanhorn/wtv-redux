import { NEW_RELEASES } from '../../../constants.js';
import { continueWatching } from '../../../features/continue-watching.js';
import { PHONE_QUERY } from '../../../utils/dom.js';

/** The Home page: what to watch next, what is new, and where to look for more. */
export function createHomePage(context) {
  const { state } = context;

  /** The homepage's own list, which is empty while the homepage cannot be loaded. */
  function newReleases(videos) {
    const placeOf = (item) => item.collectionPositions?.[NEW_RELEASES];
    return videos.filter((item) => placeOf(item) !== undefined).sort((a, b) => placeOf(a) - placeOf(b));
  }

  /** The collections with a new release, by id, each with its newest one. */
  function newestReleases() {
    const newest = new Map();
    for (const video of newReleases(context.allVideoItems()))
      if (video.parentSeriesId && !newest.has(video.parentSeriesId)) newest.set(video.parentSeriesId, video);
    return newest;
  }

  function newReleasesShelf(items) {
    return {
      key: 'new-releases',
      title: NEW_RELEASES,
      items,
      layout: 'cards',
      more: { action: 'category', label: `All ${NEW_RELEASES}`, data: { category: NEW_RELEASES } },
    };
  }

  function collectionsShelf() {
    const items = context.sortedCollections();
    return {
      key: 'collections',
      title: 'Collections',
      items,
      layout: 'cards',
      more: { action: 'mode', label: `All ${items.length} Collections`, data: { mode: 'collections' } },
    };
  }

  function continueShelf(entries) {
    const byId = new Map(entries.map((entry) => [entry.item.id, entry]));
    const isExpanded = state.expandedShelf === 'continue';
    return {
      key: 'continue',
      title: 'Continue Watching',
      note: 'The next episode in each series you started',
      items: entries.map((entry) => entry.item),
      layout: 'cards',
      isExpanded,
      more: {
        action: 'expand-shelf',
        label: isExpanded ? 'Show Fewer' : `Show All ${entries.length}`,
        data: { shelf: 'continue' },
        isAlwaysShown: isExpanded,
      },
      options: {
        describe: (item) => {
          const { title, collection, part, steps } = byId.get(item.id);
          return { title, facts: [collection, part, context.series.runtimeText(item)], steps };
        },
      },
    };
  }

  const withItems = (shelves) => shelves.filter((shelf) => shelf.items.length);

  /**
   * The banner's titles and the shelves below it. A phone shows little at once, so its banner offers
   * the video to watch next, as `upNext`, in place of the new releases.
   */
  function homeLayout(videos, store) {
    const collections = new Map(context.knownSeriesItems().map((item) => [context.series.seriesId(item), item]));
    const entries = continueWatching(videos, store, collections);
    const releases = newReleases(videos);
    const canLead = state.showHero && matchMedia(PHONE_QUERY).matches;
    const upNext = canLead ? entries.find((entry) => entry.item.image) || null : null;
    return {
      upNext,
      featured: upNext ? [upNext.item] : releases,
      shelves: withItems([
        continueShelf(entries.filter((entry) => entry !== upNext)),
        newReleasesShelf(releases),
        collectionsShelf(),
      ]),
    };
  }

  /** Something to add to a personal list that is still empty. */
  function suggestionShelves() {
    return withItems([newReleasesShelf(newReleases(context.allVideoItems())), collectionsShelf()]);
  }

  return { homeLayout, newestReleases, suggestionShelves };
}
