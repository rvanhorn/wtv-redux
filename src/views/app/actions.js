import { COLLECTION_SORTS, OTHER_VIDEOS, PLAYER_PATH, SERIES_CACHE_KEY, STORAGE_KEY } from '../../constants.js';
import { setText } from '../../components/icons.js';
import { applyAccent } from '../../features/accent.js';
import { clearList } from '../../features/clear-list.js';
import { rememberOpened } from '../../features/continue-watching.js';
import { toggleSaved } from '../../features/favorites.js';
import { applyImport, exportData } from '../../features/import-export.js';
import { filterItems } from '../../features/metadata.js';
import { resetDisplay } from '../../features/preferences.js';
import { isSearching, matchesSearch, searchTerms } from '../../features/search.js';
import { toggleWatched } from '../../features/watched.js';
import { placeOf } from '../../router/routes.js';
import { readStore, resetFilters, savePreference } from '../../state/store.js';
import { PHONE_QUERY } from '../../utils/dom.js';
import { episodeKey, stableItemId } from '../../utils/url.js';
import { CARD_SELECTOR, focusFirstCardOnScreen, moveBetweenCards, visibleCards } from './_components/card-focus.js';

const FILTER_KEYS_FROM_CONTROLS = ['category', 'year', 'status', 'sort', 'view', 'season'];
// These can take away or replace the button that ran them.
const FOCUS_KEEPING_ACTIONS = [
  'save',
  'watched',
  'reset',
  'undo',
  'dismiss-toast',
  'refresh',
  'retry-series',
  'clear-list',
  'confirm-import',
  'cancel-import',
];

/** Event handlers for buttons, filter controls, keyboard shortcuts, and in-app catalog links. */
export function createActionHandlers(context) {
  const { state } = context;

  /** Close a menu after a choice, unless the arrow keys are still walking through its options. */
  function closeChosenMenu(menu) {
    if (menu.dataset.browsing) return;
    menu.open = false;
    menu.querySelector('summary').focus();
  }

  /**
   * An action can take away the button that ran it, such as the bookmark of a card that leaves the
   * Watchlist. Keyboard focus then moves to the card that took its place, or else to the page title.
   */
  function keepFocus(button, cardIndex) {
    const { app, dialog, pageTitle } = state.refs;
    if (!app || (button.isConnected && !button.closest('[hidden]'))) return;
    if (dialog.open) {
      dialog.querySelector('.whtv-dialogclose')?.focus({ preventScroll: true });
      return;
    }
    const cards = cardIndex < 0 ? [] : visibleCards(state.refs.main);
    const neighbor = cards[Math.min(cardIndex, cards.length - 1)];
    const target = neighbor?.querySelector(`[data-action="${button.dataset.action}"]`) || pageTitle;
    target.focus({ preventScroll: true });
  }

  function handleFilterChange(event) {
    const target = event.target;
    if (!target.matches(':is(select, input):is([data-filter], [data-preference])')) return;
    if (target.dataset.preference === 'loadingScreen') {
      state.loadingScreen = target.value;
      savePreference(state, 'loadingScreen', state.loadingScreen, context.showToast);
      return;
    }
    if (target.dataset.preference === 'showHero') {
      state.showHero = target.checked;
      savePreference(state, 'showHero', state.showHero, context.showToast);
      context.renderCatalog({ preserveScroll: true });
      return;
    }
    if (target.dataset.preference === 'accent') {
      state.accent = target.value;
      applyAccent(state.refs.app, state.accent);
      savePreference(state, 'accent', state.accent, context.showToast);
      return;
    }
    const key = target.dataset.filter;
    if (key === 'collectionSort') {
      state.collectionSort = COLLECTION_SORTS.includes(target.value) ? target.value : 'page';
      savePreference(state, key, state.collectionSort, context.showToast);
      const sortMenu = target.closest('.whtv-collection-sort');
      if (sortMenu) closeChosenMenu(sortMenu);
      context.renderCatalog({ preserveScroll: true });
      return;
    }
    if (!FILTER_KEYS_FROM_CONTROLS.includes(key)) return;
    const isLeavingSeries = key === 'category' && Boolean(state.activeSeriesId);
    if (isLeavingSeries) context.router.navigate('catalog');
    state[key] = target.value;
    if (key === 'sort' || key === 'view') savePreference(state, key, target.value, context.showToast);
    const choiceMenu = target.closest('.whtv-choice-menu');
    if (choiceMenu) closeChosenMenu(choiceMenu);
    if (key === 'view') context.renderCatalog({ preserveScroll: true });
    else if (isLeavingSeries) context.renderCatalog({ preserveScroll: false });
    else context.renderFilterChange();
  }

  function leaveForOriginalSite() {
    state.disabled = true;
    context.client.cancel();
    context.series.cancel();
    state.domLoading = false;
    context.stopLoadTimer();
    clearTimeout(state.refreshTimer);
    state.observer?.disconnect();
    context.removeApp();
  }

  function toggleHeroPause(button) {
    state.heroPaused = !state.heroPaused;
    state.refs.hero.dataset.paused = String(state.heroPaused);
    button.setAttribute('aria-pressed', String(state.heroPaused));
    button.setAttribute('aria-label', state.heroPaused ? 'Resume Featured Rotation' : 'Pause Featured Rotation');
    setText(button.querySelector('span'), state.heroPaused ? 'Resume' : 'Pause');
  }

  /** Ask Warhammer TV for its homepage again and say how many videos that added. */
  async function checkForNewVideos() {
    if (state.isCheckingCatalog) return;
    const known = new Set(context.allVideoItems().map(episodeKey));
    state.isCheckingCatalog = true;
    context.beginLoading({ forceApi: true });
    await context.client.load();
    state.isCheckingCatalog = false;
    if (!state.mounted) return;
    context.renderCatalog({ preserveScroll: true });
    if (state.apiStatus === 'failed') {
      context.showToast('Warhammer TV could not be reached. Try again in a moment.');
      return;
    }
    const added = context.allVideoItems().filter((item) => !known.has(episodeKey(item))).length;
    context.showToast(added ? `${added} new ${added === 1 ? 'video' : 'videos'} found` : 'No new videos');
  }

  function clearSeriesCountCache(message = 'Episodes are being counted again') {
    const { series } = context;
    for (const [key, value] of state.seriesData)
      if (!state.seriesPending.has(key) && value.status !== 'loading') state.seriesData.delete(key);
    try {
      localStorage.removeItem(SERIES_CACHE_KEY);
    } catch {}
    state.seriesAutoCount = 0;
    context.renderCatalog({ preserveScroll: true });
    if (state.activeSeriesId) series.queue(series.activeSeries(), true);
    context.refreshKnownSeries();
    context.showToast(message);
  }

  async function refreshArtwork() {
    await context.catalog.clearArtwork();
    clearSeriesCountCache('Each collection loads its images again when you open it');
  }

  /** Home shows no filters, so those of a search made there end with it. */
  function setQuery(query) {
    state.query = query;
    if (!query.trim() && state.mode === 'home') resetFilters(state);
  }

  /** Look for the same words somewhere else. The filters of the place the viewer leaves do not apply there. */
  function moveSearch(mode) {
    const { query, refs } = state;
    context.router.navigate(mode);
    resetFilters(state);
    state.query = query;
    context.renderCatalog({ preserveScroll: false });
    refs.scopeButtons.find((button) => button.dataset.scope === mode).focus({ preventScroll: true });
  }

  /**
   * Open a collection from the search results. It shows only its matches, unless the search names the
   * collection or matches all of it.
   */
  function openMatchingCollection(id) {
    const { query } = state;
    const isNamed = matchesSearch(searchTerms(query), context.series.seriesItem(id)?.title || '');
    const videos = context.allVideoItems().filter((item) => item.parentSeriesId === id);
    const matches = filterItems(state, videos, readStore(), context.filterOptions());
    context.router.navigate('catalog', id);
    if (isNamed || matches.length === videos.length) return;
    state.query = query;
    context.renderCatalog({ preserveScroll: false });
  }

  function handleAction(event) {
    const button = event.target.closest('button[data-action]');
    if (!button || !state.refs.app?.contains(button)) return;
    const { router, series, renderCatalog, closeDialog, showToast } = context;
    const action = button.dataset.action;
    const id = button.dataset.id;
    const item = id ? context.itemById(id) || (state.detailId === id ? state.detailItem : null) : null;
    const cardIndex = visibleCards(state.refs.main).indexOf(button.closest(CARD_SELECTOR));
    if (action === 'skip-to-videos') {
      const { main, scroller, pageTitle } = state.refs;
      if (!focusFirstCardOnScreen(main, scroller)) pageTitle.focus({ preventScroll: true });
    } else if (action === 'mode') router.navigate(button.dataset.mode);
    else if (action === 'browse') router.returnToPreviousPlace();
    else if (action === 'other-videos') {
      router.navigate('catalog');
      resetFilters(state);
      state.category = OTHER_VIDEOS;
      state.type = 'Episode';
      context.knownSeriesItems().forEach((candidate) => series.queue(candidate, true));
      renderCatalog({ preserveScroll: false });
    } else if (action === 'series' && item) router.navigate('catalog', series.seriesId(item));
    else if (action === 'category' || action === 'detail-category') {
      closeDialog();
      // A category narrows All Videos or a personal list. Home and an empty list have nothing to narrow,
      // and no controls that would show the category.
      const isLeaving = Boolean(state.activeSeriesId) || state.refs.toolbar.hidden || action === 'category';
      if (isLeaving) router.navigate('catalog');
      state.category = button.dataset.category;
      if (isLeaving) renderCatalog({ preserveScroll: false });
      else context.renderFilterChange();
    } else if (action === 'part') {
      state.season = button.dataset.part;
      renderCatalog({ preserveScroll: false });
      state.refs.pageTitle.focus({ preventScroll: true });
    } else if (action === 'type') {
      state.type = button.dataset.value === 'all' && state.mode === 'catalog' ? 'Episode' : button.dataset.value;
      router.updateAddress();
      context.renderFilterChange();
    } else if (action === 'scope') {
      if (button.getAttribute('aria-pressed') !== 'true') moveSearch(button.dataset.scope);
    } else if (action === 'expand-shelf') {
      const { shelf } = button.dataset;
      state.expandedShelf = state.expandedShelf === shelf ? '' : shelf;
      renderCatalog({ preserveScroll: true });
    } else if (action === 'clear-search') {
      setQuery('');
      renderCatalog({ preserveScroll: false });
      state.refs.searchInput.focus({ preventScroll: true });
    } else if (action === 'reset') {
      const isCollections = placeOf(state) === 'collections';
      resetFilters(state);
      state.season = 'all';
      if (isCollections) state.type = 'Series';
      // Without its search Home has no list, so there is nothing to keep in place.
      if (state.mode === 'home') renderCatalog({ preserveScroll: false });
      else context.renderFilterChange();
    } else if (action === 'clear-list') clearList(state, button.dataset.list, { renderCatalog, showToast });
    else if (action === 'reset-display') resetDisplay(state, { renderCatalog, showToast });
    else if (action === 'settings-group') context.showSettingsGroup(button.dataset.group);
    else if (action === 'help-page') context.showHelpPage(button.dataset.page);
    else if (action === 'check-catalog') void checkForNewVideos();
    else if (action === 'keyword') {
      router.navigate('catalog');
      resetFilters(state);
      state.query = button.dataset.keyword || '';
      renderCatalog({ preserveScroll: false });
    } else if (action === 'save' && item) toggleSaved(state, item, { renderCatalog, showToast });
    else if (action === 'watched' && item) toggleWatched(state, item, { renderCatalog, showToast });
    else if (action === 'details') context.showDetails(item, button);
    else if (action === 'close-dialog') closeDialog();
    else if (action === 'settings') context.openSettings(button);
    else if (action === 'original') leaveForOriginalSite();
    else if (action === 'refresh') context.beginLoading({ forceApi: true });
    else if (action === 'hero-prev' || action === 'hero-next') context.advanceHero(action === 'hero-next' ? 1 : -1);
    else if (action === 'hero-pause') toggleHeroPause(button);
    else if (action === 'dismiss-toast') {
      state.refs.toast.hidden = true;
      state.undoAction = null;
    } else if (action === 'undo') {
      const undo = state.undoAction;
      state.undoAction = null;
      if (undo) undo();
    } else if (action === 'export') exportData(state, { showToast });
    else if (action === 'import') state.refs.dialog.querySelector('[data-import-file]')?.click();
    else if (action === 'confirm-import') {
      if (applyImport(state, { renderCatalog, showToast })) context.hideImportPreview();
    } else if (action === 'cancel-import') {
      state.pendingImport = null;
      context.hideImportPreview();
    } else if (action === 'retry-series' && item) {
      const seriesId = series.seriesId(item);
      state.seriesData.delete(seriesId);
      series.queue(item, true);
      renderCatalog({ preserveScroll: true });
      context.refreshSeriesDetails(seriesId);
    } else if (action === 'clear-count-cache') clearSeriesCountCache();
    else if (action === 'refresh-artwork') void refreshArtwork();
    if (FOCUS_KEEPING_ACTIONS.includes(action)) keepFocus(button, cardIndex);
  }

  function installKeyboardShortcuts() {
    window.addEventListener('keydown', (event) => {
      if (state.disabled || !state.mounted || state.refs.dialog?.open) return;
      const active = document.activeElement;
      const typing = active?.matches('input,textarea,select,[contenteditable="true"]');
      const hasModifier = event.ctrlKey || event.metaKey || event.altKey;
      if (event.key === '/' && !typing && !hasModifier) {
        event.preventDefault();
        state.refs.searchInput.focus({ preventScroll: true });
      }
      // Without a card in that direction the arrow scrolls the page as usual.
      if (!hasModifier && !event.shiftKey && moveBetweenCards(state.refs.main, event.key)) event.preventDefault();
      if (event.key === 'Escape' && active === state.refs.searchInput && state.query) {
        setQuery('');
        context.renderCatalog({ preserveScroll: false });
      }
    });
    // The viewer comes back from the player, in this tab or another, and Home offers what is next.
    document.addEventListener('visibilitychange', () => {
      if (document.hidden || !state.hasOpenedVideo || !state.mounted) return;
      state.hasOpenedVideo = false;
      context.renderCatalog({ preserveScroll: true });
    });
    // Turning a phone on its side can cross the width at which Home and Collections change their layout.
    matchMedia(PHONE_QUERY).addEventListener('change', () => context.renderCatalog({ preserveScroll: true }));
    window.addEventListener('storage', (event) => {
      if (event.key === STORAGE_KEY && state.mounted) context.renderCatalog({ preserveScroll: true });
    });
  }

  /** Note which video a link opens, also in a new tab, so that Home can offer it again, and cover the wait for it. */
  function noteOpenedVideo(event) {
    // The middle button opens a new tab too. The right button opens a menu.
    if (event.button > 1) return;
    const anchor = event.target.closest('a[href]');
    if (!anchor || !state.refs.app?.contains(anchor) || new URL(anchor.href).pathname !== PLAYER_PATH) return;
    const id = stableItemId(anchor.href);
    // A record of the homepage alone can lack the artwork, so the merged ones come first.
    const item = [...context.allVideoItems(), ...context.knownItems()].find((candidate) => candidate.id === id);
    // A click that opens a new tab leaves this page as it is.
    const isOpenedHere = event.type === 'click' && !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);
    if (isOpenedHere) context.showLoadingScreen(anchor.href, item, anchor.querySelector('img'));
    if (!item) return;
    rememberOpened(state, item);
    state.hasOpenedVideo = true;
  }

  /** Route clicks on in-app series and home links through the router instead of the host page. */
  function interceptCatalogLinks(event) {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    const anchor = event.target.closest('a[href]');
    if (!anchor || !state.refs.app?.contains(anchor) || anchor.dataset.native === 'true' || anchor.target === '_blank')
      return;
    if (anchor.dataset.whtvHome) {
      event.preventDefault();
      event.stopPropagation();
      context.router.navigate('home');
      return;
    }
    const id = new URL(anchor.href).pathname.match(/^\/series\/(\d{1,12})\/?$/)?.[1];
    if (id) {
      event.preventDefault();
      event.stopPropagation();
      if (isSearching(state) && state.refs.shelves.contains(anchor)) openMatchingCollection(id);
      else context.router.navigate('catalog', id);
    }
  }

  return {
    handleAction,
    handleFilterChange,
    installKeyboardShortcuts,
    interceptCatalogLinks,
    noteOpenedVideo,
    setQuery,
  };
}
