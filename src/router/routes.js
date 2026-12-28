import { isExcludedSeriesId } from '../utils/url.js';

// Each place outside a collection has an address of its own. Home is the bare address.
const PLACE_HASHES = {
  home: '',
  catalog: '#whtv-browse',
  collections: '#whtv-collections',
  library: '#whtv-watchlist',
  watched: '#whtv-watched',
};

/** The place a page belongs to. Collections are All Videos narrowed to its collections. */
export function placeOf({ mode, type }) {
  return mode === 'catalog' && type === 'Series' ? 'collections' : mode;
}

export function parseOverlay(hash) {
  const series = hash.match(/^#whtv-series=(\d{1,12})$/)?.[1];
  if (series && !isExcludedSeriesId(series)) return { place: 'catalog', seriesId: series };
  const place = Object.keys(PLACE_HASHES).find((name) => PLACE_HASHES[name] === hash);
  return { place: place || 'catalog', seriesId: '' };
}

export function overlayHash(place, seriesId = '') {
  return seriesId ? `#whtv-series=${seriesId}` : PLACE_HASHES[place];
}
