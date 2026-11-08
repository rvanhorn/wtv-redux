import { ALL_TITLES, OTHER_VIDEOS } from '../../constants.js';
import { sourceSignature } from '../../api/catalog.js';
import { accessLabel } from '../../api/normalize.js';
import { icon, setText } from '../../components/icons.js';
import { renderMediaGrid } from '../../components/media-grid.js';
import { syncChoiceMenu } from '../../components/navbar.js';
import { filterItems, renderMetadata } from '../../features/metadata.js';
import { readStore } from '../../state/store.js';
import { makeElement } from '../../utils/dom.js';
import { dedupeStrings } from '../../utils/text.js';
import { homeDescription } from '../home.js';
import { libraryDescription } from '../library.js';
import { renderEmpty } from './_components/empty-state.js';

const FILTER_SKELETON_MS = 280;
const MAX_SKELETON_CARDS = 12;

function skeletonCard() {
  const card = makeElement('div', 'whtv-skeleton-card');
  const body = makeElement('div', 'whtv-card-body');
  // One bar each for the title, the details, and the collection name of a real card.
  body.append(
    makeElement('span', 'whtv-skeleton whtv-skeleton-line'),
    makeElement('span', 'whtv-skeleton whtv-skeleton-line'),
    makeElement('span', 'whtv-skeleton whtv-skeleton-line'),
  );
  card.append(makeElement('div', 'whtv-skeleton whtv-skeleton-art'), body);
  return card;
}

/** The page-level render pass: header, filters, collections, hero, grid, and empty state. */
export function createCatalogView(context) {
  const { state } = context;

  function renderSeriesHeader() {
    const { series } = context;
    const refs = state.refs;
    const item = series.activeSeries();
    refs.seriesActions.hidden = !item;
    refs.backBrowse.hidden = !item;
    // An SVG element has no `hidden` property, so set the attribute.
    refs.breadcrumbSeparator.toggleAttribute('hidden', !item);
    refs.typeButtons.forEach((button) => {
      button.parentElement.hidden = Boolean(item);
    });
    refs.filterPanel.hidden = Boolean(item);
    if (!item) return;
    const id = series.seriesId(item);
    const record = state.seriesData.get(id);
    const episodes = series.activeEpisodes(id);
    const seasons = dedupeStrings(
      episodes.map((episode) => episode.seasonLabel || episode.episodeLabel?.match(/^Season \d+/)?.[0] || ''),
    ).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    syncChoiceMenu(
      refs.seasonControl,
      [['all', 'All Seasons'], ...seasons.map((season) => [season, season])],
      state.season,
    );
    refs.seasonControl.menu.hidden = seasons.length < 2;
    refs.seriesRetry.dataset.id = item.id;
    refs.seriesRetry.hidden = record?.status !== 'failed' && !record?.partial;
  }

  function emptyReason(store, active) {
    const bucket = state.mode === 'library' ? store.saved : store.watched;
    const record = active ? state.seriesData.get(context.series.seriesId(active)) : null;
    if (active)
      return record?.status === 'failed' ? 'series-source' : record?.status === 'ready' ? 'filter' : 'loading';
    if (state.mode !== 'catalog' && !Object.keys(bucket).length) return state.mode;
    if (state.mode === 'catalog' && !state.items.length) return state.sourceStatus === 'loading' ? 'loading' : 'source';
    return 'filter';
  }

  function cancelFilterSkeleton() {
    clearTimeout(state.filterSkeletonTimer);
    state.filterSkeletonTimer = null;
  }

  function renderGridSkeleton(count) {
    const skeleton = state.refs.gridSkeleton;
    skeleton.hidden = !count;
    skeleton.dataset.view = state.view;
    if (skeleton.childElementCount !== count) skeleton.replaceChildren(...Array.from({ length: count }, skeletonCard));
  }

  /**
   * Render after a filter, sort, or type change without moving the controls on screen. Filtering
   * finishes at once, so the skeleton is a short deliberate pause that marks the results as new.
   */
  function renderFilterChange() {
    cancelFilterSkeleton();
    const { toolbar, scroller } = state.refs;
    // Measured once: short placeholders can clamp the scroll, and the results must undo that.
    const offset = Math.max(0, toolbar.getBoundingClientRect().top - scroller.getBoundingClientRect().top);
    const anchor = { element: toolbar, offset };
    state.filterSkeletonTimer = setTimeout(() => {
      state.filterSkeletonTimer = null;
      renderCatalog({ anchor });
      // A dialog that closed during the pause could not return focus to a card in the hidden grid.
      const trigger = state.dialogTrigger;
      if (document.activeElement === document.body && trigger?.isConnected && !trigger.closest('[hidden]'))
        trigger.focus({ preventScroll: true });
    }, FILTER_SKELETON_MS);
    renderCatalog({ anchor });
  }

  /**
   * `anchor` puts `anchor.element` at `anchor.offset` pixels below the top of the scroller.
   * Without it, `preserveScroll` keeps the first card in place.
   */
  function renderCatalog({ preserveScroll = false, anchor = null } = {}) {
    if (!state.mounted) return;
    // A render that resets the scroll is a navigation or a search, which ends a filter skeleton.
    if (!preserveScroll && !anchor) cancelFilterSkeleton();
    const { series } = context;
    const refs = state.refs;
    const before = refs.grid?.querySelector(':not([hidden])');
    const scrollTop = refs.scroller?.scrollTop || 0;
    const anchorOffset = before ? before.getBoundingClientRect().top : 0;
    const store = readStore();
    const items = context.availableItems(store);
    const active = series.activeSeries();
    // Learned videos are ready before the homepage data, which reorders them. Painting them first
    // would show titles that the settled catalog then replaces, so the browse views wait for it.
    // They also wait for the stored catalog: homepage data that arrives first lacks its videos and
    // artwork, so the grid would grow under the viewer and the banner would appear late.
    const isAwaitingCatalog =
      state.mode === 'catalog' &&
      !active &&
      (['idle', 'loading'].includes(state.apiStatus) || state.catalogStatus === 'seeded');
    const visible = isAwaitingCatalog ? [] : filterItems(state, items, store, context.filterOptions());
    const isAllVideos = state.mode === 'catalog' && !active && state.type !== 'Series';
    const name = active
      ? state.seriesData.get(series.seriesId(active))?.item?.title || active.title
      : state.mode === 'library'
        ? 'My Watchlist'
        : state.mode === 'watched'
          ? 'Watched'
          : isAllVideos
            ? state.category === OTHER_VIDEOS
              ? OTHER_VIDEOS
              : 'All Videos'
            : 'All Videos';
    refs.navs.forEach((ref) => {
      if (ref.mode === state.mode && !active) ref.button.setAttribute('aria-current', 'page');
      else ref.button.removeAttribute('aria-current');
      setText(
        ref.count,
        ref.mode === 'library'
          ? Object.keys(store.saved).length
          : ref.mode === 'watched'
            ? Object.keys(store.watched).length
            : '',
      );
    });
    setText(refs.pageTitle, name);
    refs.pageTitle.classList.toggle('whtv-breadcrumb-current', Boolean(active));
    refs.pageDescription.hidden = Boolean(active);
    if (!active)
      setText(
        refs.pageDescription,
        isAllVideos
          ? 'Browse videos from all your collections.'
          : state.mode === 'catalog'
            ? homeDescription
            : libraryDescription(state.mode),
      );
    setText(
      refs.pageCount,
      isAllVideos
        ? `${items.length} videos`
        : `${items.length} titles${state.apiItems.length ? ' · Homepage selections' : ''}`,
    );
    // On the personal lists this would count the whole catalog; the section count shows the list.
    refs.pageCount.hidden = Boolean(active) || state.mode !== 'catalog';
    setText(
      refs.resultTitle,
      active
        ? 'Episodes'
        : state.query
          ? 'Search Results'
          : state.category !== ALL_TITLES
            ? state.category
            : state.mode === 'library'
              ? 'Saved for Later'
              : state.mode === 'watched'
                ? 'Your Viewing History'
                : state.type === 'Series'
                  ? 'Collections'
                  : 'Explore the Catalog',
    );
    const isLoadingCollections =
      isAllVideos && [...state.seriesData.values()].some((record) => record.status === 'loading');
    setText(
      refs.resultCount,
      `${visible.length} ${active ? (visible.length === 1 ? 'episode' : 'episodes') : isAllVideos ? 'videos' : 'titles'}${isLoadingCollections ? ' · Loading collections…' : ''}`,
    );
    refs.resultCount.classList.toggle('whtv-resultcount-emphasis', Boolean(active));
    if (refs.searchInput.value !== state.query) refs.searchInput.value = state.query;
    refs.searchClear.hidden = !state.query;
    refs.searchKey.hidden = Boolean(state.query);
    refs.sortInputs.forEach((input) => {
      input.checked = input.value === state.sort;
    });
    syncChoiceMenu(refs.statusControl, null, state.status);
    refs.typeButtons.forEach((button) =>
      button.setAttribute(
        'aria-pressed',
        String(button.dataset.value === (state.type === 'Series' ? 'Series' : 'all')),
      ),
    );
    refs.viewInputs.forEach((input) => {
      input.checked = input.value === state.view;
    });
    refs.grid.dataset.view = state.view;
    const displayIcon = state.view === 'compact' ? 'compact' : state.view === 'list' ? 'list' : 'browse';
    refs.viewMenu.querySelector('summary .whtv-icon').replaceWith(icon(displayIcon));
    context.renderCollections(active ? state.items : items, store);
    renderSeriesHeader();
    context.renderHero(visible);
    const reason = isAwaitingCatalog ? 'loading' : visible.length ? '' : emptyReason(store, active);
    // The episodes known before a collection loads are a partial list whose artwork and order the
    // collection's own list can replace, so placeholder cards stand in until it settles.
    const isAwaitingCollection = Boolean(active) && state.seriesData.get(series.seriesId(active))?.status === 'loading';
    const isSkeleton = isAwaitingCollection || (Boolean(state.filterSkeletonTimer) && (!reason || reason === 'filter'));
    const wasHidden = refs.grid.hidden;
    renderEmpty(state, isSkeleton ? '' : reason);
    refs.grid.hidden = Boolean(reason) || isSkeleton;
    refs.grid.setAttribute('aria-busy', String(reason === 'loading' || isAwaitingCollection));
    renderGridSkeleton(isSkeleton ? Math.min(visible.length || 3, MAX_SKELETON_CARDS) : 0);
    renderMediaGrid(state, visible, store, {
      knownItems: context.knownItems,
      sourceSignature,
      seriesCountLabel: series.seriesCountLabel,
      runtimeText: series.runtimeText,
      seriesData: state.seriesData,
      seriesId: series.seriesId,
      accessLabel,
      renderMetadata,
    });
    if (wasHidden && !refs.grid.hidden && !matchMedia('(prefers-reduced-motion: reduce)').matches)
      refs.grid.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 280, easing: 'ease-out' });
    setText(
      refs.footerScope,
      active
        ? 'Counts show the videos available in this collection.'
        : isAllVideos
          ? 'Videos from all collections, including videos without a named collection.'
          : state.mode === 'catalog'
            ? `${state.items.length} loaded titles · Homepage selections, not the full service catalog`
            : 'Watchlist and watched marks are local. Export or import them in Settings.',
    );
    if (anchor)
      refs.scroller.scrollTop +=
        anchor.element.getBoundingClientRect().top - refs.scroller.getBoundingClientRect().top - anchor.offset;
    // A page still at the top stays there; anchoring would scroll past content added above the grid.
    else if (preserveScroll && scrollTop > 0) {
      if (before?.isConnected && !before.hidden)
        refs.scroller.scrollTop = scrollTop + (before.getBoundingClientRect().top - anchorOffset);
      else
        refs.scroller.scrollTop = Math.min(
          scrollTop,
          Math.max(0, refs.scroller.scrollHeight - refs.scroller.clientHeight),
        );
    } else refs.scroller.scrollTop = 0;
    if (state.detailId) context.updateDetailActions();
    series.observeCards(context.itemById);
  }

  return { renderCatalog, renderFilterChange };
}
