import { currentRouteKey, isExcludedSeriesId, isPlayerPage, seriesIdFromHref, shouldEagerMount } from '../utils/url.js';
import { overlayHash, parseOverlay, placeOf } from './routes.js';

export function createRouter(state, handlers) {
  function overlayPathname(place, seriesId) {
    const isPersonalList = ['library', 'watched'].includes(place);
    return !isPersonalList && !seriesId && location.pathname.startsWith('/series/') ? '/' : location.pathname;
  }

  /** Change the address without the router taking it for a navigation of the host page. */
  function writeAddress(method, pathname, hash) {
    state.overlayHistoryWrite = true;
    try {
      history[method]({ whtv: true }, '', `${pathname}${location.search}${hash}`);
    } finally {
      state.overlayHistoryWrite = false;
    }
  }

  /** Open a place, or the collection `seriesId`. `place` is one of those `placeOf` names. */
  function navigate(place, seriesId = '', push = true) {
    if (isExcludedSeriesId(seriesId)) seriesId = '';
    if (state.refs.dialog?.open) state.refs.dialog.close();
    if (seriesId && !state.activeSeriesId) state.browseSnapshot = handlers.snapshot();
    const snapshot = state.browseSnapshot;
    const restore = !seriesId && state.activeSeriesId && snapshot && placeOf(snapshot.filters) === place;
    state.mode = place === 'collections' ? 'catalog' : place;
    state.activeSeriesId = seriesId;
    state.season = 'all';
    state.expandedShelf = '';
    handlers.resetFilters();
    if (state.mode === 'catalog' && !seriesId) state.type = place === 'collections' ? 'Series' : 'Episode';
    if (restore) Object.assign(state, snapshot.filters);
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
    if (seriesId) handlers.queueSeries(handlers.seriesItem(seriesId), true);
    handlers.loadHomeData();
    handlers.renderCatalog({ preserveScroll: false });
    if (restore && state.refs.scroller) state.refs.scroller.scrollTop = snapshot.scroll;
    else state.refs.pageTitle?.focus({ preventScroll: true });
  }

  /** The page the viewer opened the current collection from. */
  function previousPlace() {
    return state.browseSnapshot ? placeOf(state.browseSnapshot.filters) : 'catalog';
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
      return;
    }
    handlers.installObserver();
    if (shouldEagerMount()) {
      handlers.mountApp();
      openAddress();
      handlers.restoreScroll(nextRoute, 0);
    } else handlers.removeApp();
    handlers.beginLoading('Loading Warhammer TV data…', true);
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

  return { navigate, previousPlace, updateAddress, openAddress, install };
}
