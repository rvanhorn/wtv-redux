import { HOME_DATA_MAX_CHARS, HOME_DATA_PATH, HOME_DATA_TIMEOUT_MS } from '../constants.js';
import { currentRouteKey, isPlayerPage, shouldEagerMount } from '../utils/url.js';
import { findFeedPayload, normalizeHomeData, payloadFromScripts } from './normalize.js';
import { decodeRouteData, embeddedRouteData } from './route-data.js';

export function currentPayload() {
  try {
    return findFeedPayload(window.__reactRouterContext?.state) || payloadFromScripts(document.scripts);
  } catch {
    return null;
  }
}

// The homepage document embeds the same data the homepage data request returns. Only the homepage
// route's entry counts: a tab opened on a series page embeds that series' data instead.
function embeddedHomePayload() {
  if (location.pathname !== '/') return null;
  // The site's router fills `state` once it starts; until then only the page's script holds the data.
  const routeData = window.__reactRouterContext?.state || embeddedRouteData(document.scripts);
  const payload = routeData?.loaderData?.['routes/_index'];
  return Array.isArray(payload?.serverLoadedFeeds) ? payload : null;
}

export function createCatalogClient({ state, onData, onFailure, isLive }) {
  // The embedded data is as old as the document, so it serves only the first homepage load.
  let embeddedPayloadUsed = false;

  function cancel() {
    state.apiEpoch += 1;
    const request = state.apiRequest;
    state.apiRequest = null;
    if (request) {
      clearTimeout(request.timer);
      request.controller.abort();
    }
  }

  function load(force = false) {
    if (state.disabled || isPlayerPage() || !shouldEagerMount()) return null;
    if (state.apiRequest) return state.apiRequest.promise;
    if (state.apiAttempted && !force) return null;
    state.apiAttempted = true;
    state.apiError = '';
    const embedded = force || embeddedPayloadUsed ? null : embeddedHomePayload();
    if (embedded) {
      embeddedPayloadUsed = true;
      onData(normalizeHomeData(embedded));
      return null;
    }
    state.apiStatus = 'loading';
    const request = {
      epoch: ++state.apiEpoch,
      route: state.routeKey,
      controller: new AbortController(),
      timer: null,
      timedOut: false,
      promise: null,
    };
    const live = () =>
      state.apiRequest === request &&
      state.apiEpoch === request.epoch &&
      state.routeKey === request.route &&
      currentRouteKey() === request.route &&
      !state.disabled &&
      !isPlayerPage() &&
      (!isLive || isLive(request));
    state.apiRequest = request;
    request.timer = setTimeout(() => {
      request.timedOut = true;
      request.controller.abort();
    }, HOME_DATA_TIMEOUT_MS);
    request.promise = (async () => {
      try {
        const response = await fetch(new URL(HOME_DATA_PATH, location.origin).href, {
          method: 'GET',
          credentials: 'same-origin',
          mode: 'same-origin',
          // The site lets browsers reuse this answer for a minute, and its own pages request it too.
          cache: force ? 'no-store' : 'default',
          redirect: 'error',
          signal: request.controller.signal,
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        if (Number(response.headers.get('content-length')) > HOME_DATA_MAX_CHARS)
          throw new Error('Catalog response too large');
        if (!/\bx-script\b/i.test(response.headers.get('content-type') || ''))
          throw new Error('The endpoint did not return route data');
        const body = await response.text();
        if (body.length > HOME_DATA_MAX_CHARS) throw new Error('Catalog response too large');
        if (!live()) return;
        let payload;
        try {
          payload = findFeedPayload(decodeRouteData(body));
        } catch {
          throw new Error('Invalid route data');
        }
        const result = normalizeHomeData(payload);
        if (!live()) return;
        onData(result);
      } catch (error) {
        if (!live()) return;
        state.apiStatus = 'failed';
        const known = [
          'Catalog response too large',
          'The endpoint did not return route data',
          'Invalid route data',
          'Unexpected catalog response',
        ];
        state.apiError = request.timedOut
          ? 'Homepage request timed out; using page scan'
          : /^HTTP \d{3}$/.test(error?.message || '')
            ? `Homepage request failed (${error.message}); using page scan`
            : known.includes(error?.message)
              ? `${error.message}; using page scan`
              : 'Homepage request unavailable; using page scan';
        onFailure?.(error);
      } finally {
        clearTimeout(request.timer);
        if (live()) {
          state.apiRequest = null;
        }
      }
    })();
    return request.promise;
  }

  return { load, cancel };
}
