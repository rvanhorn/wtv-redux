import {
  currentRouteKey,
  isExcludedSeriesId,
  isPlayerPage,
  isSignInPage,
  seriesIdFromHref,
  shouldEagerMount,
} from '../utils/url.js';
import { overlayHash, parseOverlay, placeOf } from './routes.js';

export function createRouter(state, handlers) {
  function overlayPathname(place, seriesId) {
    const isPersonalList = ['library', 'watched'].includes(place);
    return !isPersonalList && !seriesId && location.pathname.startsWith('/series/') ? '/' : location.pathname;
  }

  /** The step of the browser history on screen, counted from the page the viewer loaded. */
  const historyStep = () => history.state?.whtvStep || 0;

  /** Change the address without the router taking it for a navigation of the host page. */
  function writeAddress(method, pathname, hash) {
    const whtvStep = method === 'pushState' ? historyStep() + 1 : historyStep();
    state.overlayHistoryWrite = true;
    try {
      history[method]({ whtv: true, whtvStep }, '', `${pathname}${location.search}${hash}`);
    } finally {
      state.overlayHistoryWrite = false;
    }
  }

  /** What the viewer left at the step that Back or Forward returned to, if it showed this page. */
  function snapshotOfStep(place, seriesId) {
    const snapshot = state.stepSnapshots.get(historyStep());
    return snapshot?.address === overlayHash(place, seriesId) ? snapshot : null;
  }

  /**
   * Open a place, or the collection `seriesId`. `place` is one of those `placeOf` names. Only
   * `isReturn` and the browser's history bring back the search, filters, and scroll left there.
   */
  function navigate(place, seriesId = '', push = true, isReturn = false) {
    if (isExcludedSeriesId(seriesId)) seriesId = '';
    if (state.refs.dialog?.open) state.refs.dialog.close();
    const left = {
      ...handlers.snapshot(),
      address: overlayHash(placeOf(state), state.activeSeriesId),
      openedFrom: state.activeSeriesId ? state.browseSnapshot : null,
    };
    state.stepSnapshots.set(state.historyStep, left);
    const snapshot = isReturn ? state.browseSnapshot : push ? null : snapshotOfStep(place, seriesId);
    // Back into a collection leads on to the page it was opened from, not to the page just left.
    if (seriesId && snapshot) state.browseSnapshot = snapshot.openedFrom;
    else if (seriesId && !state.activeSeriesId) state.browseSnapshot = left;
    state.mode = place === 'collections' ? 'catalog' : place;
    state.activeSeriesId = seriesId;
    state.season = 'all';
    state.expandedShelf = '';
    handlers.resetFilters();
    if (state.mode === 'catalog' && !seriesId) state.type = place === 'collections' ? 'Series' : 'Episode';
    if (snapshot) Object.assign(state, snapshot.filters);
    if (push) {
      const hash = overlayHash(place, seriesId);
      const pathname = overlayPathname(place, seriesId);
      const routeChangedByNavigation = location.pathname !== pathname;
      if (location.hash !== hash || location.pathname !== pathname) {
        writeAddress('pushState', pathname, hash);
        if (routeChangedByNavigation) {
          routeChanged();
          return;
        }
      }
    }
    state.overlayHash = location.hash || '';
    state.historyStep = historyStep();
    if (seriesId) handlers.queueSeries(handlers.seriesItem(seriesId), true);
    handlers.loadHomeData();
    handlers.renderCatalog({ preserveScroll: false });
    if (snapshot) handlers.restorePlace(snapshot.place);
    state.refs.pageTitle?.focus({ preventScroll: true });
  }

  /** The page the viewer opened the current collection from. */
  function previousPlace() {
    return state.browseSnapshot ? placeOf(state.browseSnapshot.filters) : 'catalog';
  }

  /** Leave the current collection for the page it was opened from, as the viewer left it. */
  function returnToPreviousPlace() {
    navigate(previousPlace(), '', true, true);
  }

  /** Put the current place in the address after a control changed it without a navigation. */
  function updateAddress() {
    writeAddress('replaceState', location.pathname, overlayHash(placeOf(state), state.activeSeriesId));
    state.overlayHash = location.hash || '';
  }

  /** Follow the address. Without an overlay hash it means Home, or the collection of a series page. */
  function sync() {
    const hash = location.hash || '';
    if (hash ? !hash.startsWith('#whtv-') : !state.overlayHash) return false;
    if (!hash) {
      const routeSeriesId = seriesIdFromHref(location.href);
      navigate(routeSeriesId ? 'catalog' : 'home', routeSeriesId, false);
      return true;
    }
    const { place, seriesId } = parseOverlay(hash);
    const pathname = overlayPathname(place, seriesId);
    if (location.pathname !== pathname) {
      writeAddress('replaceState', pathname, hash);
      routeChanged();
      return true;
    }
    navigate(place, seriesId, false);
    return true;
  }

  /** Follow the address of a page that just loaded. The viewer has seen nothing yet that a collection could lead back to. */
  function openAddress() {
    sync();
    state.historyStep = historyStep();
    state.stepSnapshots.clear();
    state.browseSnapshot = null;
  }

  function routeChanged() {
    const nextRoute = currentRouteKey();
    if (nextRoute === state.routeKey) {
      if ((location.hash || '') === (state.overlayHash || '')) {
        if (!state.disabled) handlers.queueSourceRefresh(250);
        return;
      }
      sync();
      return;
    }
    // The site moves a signed-out viewer's address to its sign-in page by itself, a moment after loading.
    // The page open in this app stays, and so does the homepage request it waits for.
    if (state.mounted && isSignInPage()) {
      if (state.apiRequest) state.apiRequest.route = nextRoute;
      state.routeKey = nextRoute;
      state.overlayHash = '';
      return;
    }
    handlers.rememberScroll();
    handlers.cancelHomeRequest();
    state.apiAttempted = false;
    state.domItems = [];
    state.domLoading = false;
    state.routeKey = nextRoute;
    state.overlayHash = '';
    state.browseSnapshot = null;
    state.sourceSignature = '';
    handlers.resetFilters();
    state.heroId = '';
    if (state.refs.dialog?.open) state.refs.dialog.close();
    const routeSeriesId = seriesIdFromHref(location.href);
    state.activeSeriesId = isExcludedSeriesId(routeSeriesId) ? '' : routeSeriesId;
    state.mode = state.activeSeriesId ? 'catalog' : 'home';
    state.season = 'all';
    state.loadAttempt = 0;
    state.refreshQueuedAt = 0;
    handlers.stopLoadTimer();
    clearTimeout(state.refreshTimer);
    if (state.disabled || isPlayerPage()) {
      handlers.cancelSeriesRequests();
      handlers.removeApp();
      if (state.disabled) handlers.stopPlayerMenu();
      else handlers.startPlayerMenu();
      return;
    }
    handlers.stopPlayerMenu();
    handlers.installObserver();
    if (shouldEagerMount()) {
      handlers.mountApp();
      openAddress();
      handlers.restoreScroll(nextRoute, 0);
    } else handlers.removeApp();
    handlers.beginLoading({ reset: true });
    if (state.activeSeriesId) handlers.queueSeries(handlers.activeSeries(), true);
  }

  function install() {
    if (state.historyHooked) return;
    state.historyHooked = true;
    ['pushState', 'replaceState'].forEach((method) => {
      const original = history[method];
      history[method] = function patchedHistory(...args) {
        const result = original.apply(this, args);
        if (!state.overlayHistoryWrite) setTimeout(routeChanged, 0);
        return result;
      };
    });
    window.addEventListener('popstate', () => setTimeout(routeChanged, 0));
    window.addEventListener('hashchange', () => {
      if (!state.disabled && state.mounted && (location.hash || '') !== (state.overlayHash || '')) sync();
    });
  }

  return { navigate, previousPlace, returnToPreviousPlace, updateAddress, openAddress, install };
}
