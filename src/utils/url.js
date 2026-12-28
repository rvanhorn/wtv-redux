import { PLAYER_PATH } from '../constants.js';
import { uniqueText, cleanText } from './text.js';

const EXCLUDED_SERIES_IDS = new Set(['25852']);
const MAX_PARSED_LINKS = 4000;

// A render asks for the identity of every title several times, and a player link is about 2,000
// characters long, so each link is parsed once.
const parsedLinks = new Map();

function parseLink(href) {
  let link = parsedLinks.get(href);
  if (link) return link;
  try {
    const url = new URL(href, window.location.origin);
    const selfLink = url.searchParams.get('self-link') || '';
    const video = selfLink.match(/video-preload\/(\d+)\/streams\/(\d+)/i);
    const compactSelfLink = selfLink.split(/[?&]play_next_/i)[0];
    link = {
      pathname: url.pathname,
      seriesId: url.origin === window.location.origin ? url.pathname.match(/^\/series\/(\d{1,12})\/?$/)?.[1] || '' : '',
      // Empty when only the title can tell this link's item from another.
      itemId: url.pathname.startsWith('/series/')
        ? `series:${url.pathname.split('/').filter(Boolean).pop()}`
        : video
          ? `video:${video[1]}:${video[2]}`
          : compactSelfLink
            ? `player:${compactSelfLink}`
            : '',
    };
    url.hash = '';
    url.searchParams.delete('screen-id');
    if (url.pathname.length > 1) url.pathname = url.pathname.replace(/\/+$/, '');
    link.canonicalHref = url.toString();
  } catch {
    link = { isInvalid: true, seriesId: '', canonicalHref: String(href || '') };
  }
  if (parsedLinks.size >= MAX_PARSED_LINKS) parsedLinks.clear();
  parsedLinks.set(href, link);
  return link;
}

export function seriesIdFromHref(value) {
  return parseLink(value).seriesId;
}

export function isExcludedSeriesId(value) {
  return EXCLUDED_SERIES_IDS.has(String(value ?? ''));
}

export function isExcludedSeriesHref(value) {
  const id = seriesIdFromHref(value);
  return Boolean(id && isExcludedSeriesId(id));
}

export function canonicalHref(href) {
  return parseLink(href).canonicalHref;
}

/** `title` may be a function, which runs only when the link alone does not identify the item. */
export function stableItemId(href, title = '') {
  const link = parseLink(href);
  if (link.itemId) return link.itemId;
  const titleText = uniqueText(typeof title === 'function' ? title() : title);
  return link.isInvalid ? `${href}::${titleText}` : `player:${link.pathname}:${titleText}`;
}

export function currentRouteKey() {
  return `${window.location.pathname}${window.location.search}`;
}

export function isPlayerPage() {
  return /^\/player(?:\/|$)/.test(window.location.pathname);
}

export function isSignInPage() {
  return /^\/oauth(?:\/|$)/.test(window.location.pathname);
}

export function shouldEagerMount() {
  return window.location.pathname === '/' || window.location.pathname.startsWith('/series/');
}

export function catalogHref(value) {
  if (typeof value !== 'string' || !value) return '';
  try {
    const url = new URL(value, location.origin);
    if (isExcludedSeriesHref(url.href)) return '';
    return url.origin === location.origin &&
      /^https?:$/.test(url.protocol) &&
      (/^\/player\/?$/.test(url.pathname) || /^\/series\/[\w-]+\/?$/.test(url.pathname))
      ? url.href
      : '';
  } catch {
    return '';
  }
}

export function imageHref(value) {
  if (typeof value !== 'string' || !value) return '';
  try {
    const url = new URL(value, location.origin);
    return url.protocol === 'https:' ? url.href : '';
  } catch {
    return '';
  }
}

export function fieldText(value, max = 8000) {
  return typeof value === 'string' ? cleanText(value).slice(0, max) : '';
}

export function yearValue(value) {
  const number = Number(value);
  return Number.isInteger(number) && number >= 1800 && number <= 2200 ? number : null;
}

export function dateValue(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}(?:T.*)?$/.test(value)) return '';
  const day = value.slice(0, 10);
  const date = new Date(`${day}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === day ? day : '';
}

export function dateText(value) {
  return value
    ? new Date(`${value}T00:00:00Z`).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        timeZone: 'UTC',
      })
    : '';
}

export function episodeKey(item) {
  return item.sourceId || item.id.match(/^video:(\d+):/)?.[1] || item.id;
}

export function durationSeconds(value) {
  if (!value) return null;
  if (/^\d+(?::\d{2}){1,2}$/.test(value))
    return value.split(':').reduce((total, number) => total * 60 + Number(number), 0);
  const minutes = value.match(/^(\d+)\s*min/i);
  return minutes ? Number(minutes[1]) * 60 : null;
}

export function portableHref(value, depth = 0) {
  if (typeof value !== 'string' || depth > 4) return '';
  try {
    const url = new URL(value, location.origin);
    if (depth === 0) {
      if (
        !['warhammertv.com', 'www.warhammertv.com', new URL(location.origin).hostname].includes(url.hostname) ||
        url.protocol !== 'https:'
      )
        return '';
      if (/^\/series\/\d{1,12}\/?$/.test(url.pathname))
        return isExcludedSeriesHref(url.href) ? '' : new URL(url.pathname, location.origin).href;
      if (url.pathname !== PLAYER_PATH) return '';
      const self = portableHref(url.searchParams.get('self-link'), depth + 1);
      if (!self) return '';
      const target = new URL(PLAYER_PATH, location.origin);
      target.searchParams.set('self-link', self);
      const screen = url.searchParams.get('screen-id');
      if (screen && /^[\w-]{1,80}$/.test(screen)) target.searchParams.set('screen-id', screen);
      return target.href;
    }
    if (url.origin !== 'https://zapp-gw.web.app' || !/^\/beacon\/video-preload\/\d+\/streams\/\d+$/.test(url.pathname))
      return '';
    const target = new URL(url.origin + url.pathname);
    for (const key of ['ageRating', 'overrideType', 'free', 'play_next_ids']) {
      const parameter = url.searchParams.get(key);
      if (parameter && parameter.length < 20000 && /^[\w,:.-]+$/.test(parameter))
        target.searchParams.set(key, parameter);
    }
    const next = url.searchParams.get('play_next_feed_url');
    if (next) {
      const clean = portableHref(next, depth + 1);
      if (clean) target.searchParams.set('play_next_feed_url', clean);
    }
    return target.href;
  } catch {
    return '';
  }
}

export function portableImage(value) {
  const source = imageHref(value);
  if (!source) return '';
  const url = new URL(source);
  return [
    'warhammertv.com',
    'www.warhammertv.com',
    'beacon.playback.api.brightcove.com',
    'assets-secure.applicaster.com',
    'assets-production.applicaster.com',
  ].includes(url.hostname) && !url.search
    ? source
    : '';
}
