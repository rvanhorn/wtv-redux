import { setImage, setText } from '../../../components/icons.js';
import { patchSaveButton } from '../../../components/media-card.js';
import { syncChoiceMenu } from '../../../components/navbar.js';
import { collectionSections, watchedCount } from '../../../features/collection-parts.js';
import { filterItems, renderMetadata } from '../../../features/metadata.js';

const countVideos = (count) => `${count} ${count === 1 ? 'video' : 'videos'}`;

/** The page of one collection: its parts, its stories in order, and what it is about. */
export function createCollectionPage(context) {
  const { state } = context;

  const titleOf = (series) => state.seriesData.get(context.series.seriesId(series))?.item?.title || series.title;

  /**
   * The videos to list, narrowed to the chosen part, and the shelves that divide them. There are no
   * shelves for a collection without parts or a story, or while a search or a sort has its own order.
   * `items` holds the whole collection, which decides its parts and its banner, and `videos` those that
   * passed the search, in the chosen order.
   */
  function collectionLayout(series, items, videos, store) {
    const wholeCollection = filterItems(
      { ...state, query: '', sort: 'recommended' },
      items,
      store,
      context.filterOptions(),
    );
    const sections = collectionSections(wholeCollection, titleOf(series));
    const chosen = sections.find((section) => section.title === state.season);
    const shown = chosen ? [chosen] : sections;
    const hasPageOrder = state.sort === 'recommended' && !state.query.trim();
    const hasStory = sections.some((section) => section.isStory);
    const isDivided = hasPageOrder && (shown.length > 1 || hasStory);
    // A banner shows one video: the next episode of a story, or a pick from a single list. A
    // collection of several parts says what it holds instead.
    const hasBanner = sections.length < 2 || hasStory;
    return {
      sections,
      videos: chosen ? videos.filter((item) => chosen.items.includes(item)) : videos,
      shelves: isDivided ? shown.map((section) => shelfOf(section, store, hasStory)) : [],
      hasBanner,
      hasIntro: !hasBanner && !chosen && !state.query.trim(),
    };
  }

  /** The other videos of a collection with a story, such as a Final Cut, stand in rows like its episodes. */
  function shelfOf(section, store, isInRows) {
    const count = section.items.length;
    return {
      key: `part:${state.activeSeriesId}:${section.title}`,
      title: section.title,
      note: section.isStory ? `${watchedCount(section.items, store)} of ${count} watched` : countVideos(count),
      items: section.items,
      layout: isInRows ? 'episodes' : 'cards',
      more: isInRows ? null : { action: 'part', label: `Show All ${count}`, data: { part: section.title } },
    };
  }

  function renderPartsMenu(sections) {
    const { seasonControl } = state.refs;
    const isPartChosen = sections.some((section) => section.title === state.season);
    syncChoiceMenu(
      seasonControl,
      [['all', 'All Parts'], ...sections.map(({ title, items }) => [title, `${title} (${items.length})`])],
      isPartChosen ? state.season : 'all',
    );
    seasonControl.menu.hidden = !isPartChosen && sections.filter((section) => !section.isExtra).length < 2;
  }

  function renderIntro(series, layout, store) {
    const { refs } = state;
    refs.intro.hidden = !layout?.hasIntro;
    if (refs.intro.hidden) return;
    const record = state.seriesData.get(context.series.seriesId(series));
    setImage(refs.introImage, series.image || layout.videos.find((item) => item.image)?.image);
    setText(refs.introDescription, record?.description || series.description);
    renderMetadata(refs.introMetadata, [
      countVideos(layout.videos.length),
      `${layout.sections.length} parts`,
      `${watchedCount(layout.videos, store)} watched`,
    ]);
    refs.introSave.dataset.id = series.id;
    patchSaveButton(refs.introSave, series, store, true);
  }

  return { collectionLayout, renderPartsMenu, renderIntro };
}
