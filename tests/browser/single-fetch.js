import { fixtureDocument } from './fixtures.js';

// How warhammertv.com has answered since it moved to React Router 7 "single fetch" (2026-12-24).
export const HOME_ROUTE = 'routes/_index';
export const SERIES_ROUTE = 'routes/$';
export const SINGLE_FETCH_CONTENT_TYPE = 'text/x-script; charset=utf-8';

// One line of JSON holding a flat array: element 0 is the root value, object keys and all children
// are indexes into the array, and equal values share one index.
export function encodeSingleFetch(root) {
  const flat = [];
  const indexes = new Map();
  const pending = [];
  const indexOf = (value) => {
    if (value === null) return -5;
    if (value === undefined) return -7;
    if (!indexes.has(value)) {
      indexes.set(value, flat.length);
      if (typeof value === 'object') pending.push(value);
      flat.push(value);
    }
    return indexes.get(value);
  };
  const encodeChildren = (value) => {
    if (value instanceof URL) return ['U', value.href];
    if (Array.isArray(value)) return value.map((child) => indexOf(child));
    return Object.fromEntries(Object.entries(value).map(([key, child]) => [`_${indexOf(key)}`, indexOf(child)]));
  };
  indexOf(root);
  while (pending.length) {
    const value = pending.pop();
    flat[indexes.get(value)] = encodeChildren(value);
  }
  return `${JSON.stringify(flat)}\n`;
}

// Each live feed names its source as a URL object, which the encoding writes as a tagged value.
function liveRouteData(payload) {
  return {
    ...payload,
    serverLoadedFeeds: payload.serverLoadedFeeds.map((wrapper, index) => ({
      ...wrapper,
      feed: { ...wrapper.feed, _feedPath: new URL(`https://zapp-gw.web.app/beacon/playlists/${index}/assets`) },
    })),
  };
}

export function singleFetchBody(route, payload) {
  return encodeSingleFetch({ [route]: { data: liveRouteData(payload) } });
}

export function sitePage(route, payload) {
  const encoded = encodeSingleFetch({
    loaderData: { root: { locale: 'en' }, [route]: liveRouteData(payload) },
    actionData: null,
    errors: null,
  });
  const literal = JSON.stringify(encoded).replace(
    /[&<>\u2028\u2029]/g,
    (character) => `\\u${character.charCodeAt(0).toString(16).padStart(4, '0')}`,
  );
  return `${fixtureDocument}<script>window.__reactRouterContext = {"basename":"/","ssr":true,"isSpaMode":false};window.__reactRouterContext.stream = new ReadableStream({start(controller){window.__reactRouterContext.streamController = controller;}}).pipeThrough(new TextEncoderStream());</script><script>window.__reactRouterContext.streamController.enqueue(${literal});</script><script>window.__reactRouterContext.streamController.close();</script>`;
}
