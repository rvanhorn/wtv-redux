// Realistic failure: warhammertv.com moved to React Router "single fetch" and answered the old data
// addresses with its ordinary HTML page, so every daily refresh of the bundled catalog failed. The
// refresh reads the site's current data addresses, and a failed request never damages the seed.
//
// Realistic failure: the site lists one feed per possible season and answers a season that does not
// exist with a 404 "Season not found". Counted as a failure, it marks every series incomplete, so the
// app downloads each one again on every visit. Ignoring a real failure is worse: a half-downloaded
// series is stored as complete and its missing videos are never fetched.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { refreshCatalog } from '../../scripts/refresh-catalog.mjs';
import { normalizeSeriesPayload } from '../../src/api/series.js';
import { homePayload, paintingDeskPayload, seriesPayload } from '../browser/fixtures.js';
import {
  HOME_ROUTE,
  SERIES_ROUTE,
  SINGLE_FETCH_CONTENT_TYPE,
  singleFetchBody,
  sitePage,
} from '../browser/single-fetch.js';

const quietLog = () => {};
const previousSeed = {
  schemaVersion: 1,
  updatedAt: '2026-01-01T00:00:00.000Z',
  series: [
    { id: '25751', title: 'Painting Desk', lastKnownVideoCount: 20, videoCountIsExact: false },
    { id: '303', title: 'Gone Series', lastKnownVideoCount: 4, videoCountIsExact: true },
  ],
  videos: [],
};

function response(body, contentType) {
  return new Response(body, { status: 200, headers: { 'content-type': contentType } });
}

// The site ignores an unknown query, so the old `?_data=` addresses answer with the ordinary page.
function fakeFetch(seriesPayloads) {
  return async (url) => {
    const { pathname, searchParams } = new URL(url);
    const id = pathname.match(/^\/series\/(\d+)(?:\.data)?$/)?.[1];
    const route = id ? SERIES_ROUTE : HOME_ROUTE;
    const payload = id ? seriesPayloads[id] : homePayload;
    if (payload && pathname === (id ? `/series/${id}` : '/'))
      return response(sitePage(route, payload), 'text/html; charset=utf-8');
    if (payload && pathname === (id ? `/series/${id}.data` : '/_root.data') && searchParams.get('_routes') === route)
      return response(singleFetchBody(route, payload), SINGLE_FETCH_CONTENT_TYPE);
    return new Response('not found', { status: 404 });
  };
}

const seriesItem = {
  id: 'series:101',
  sourceId: '101',
  type: 'Series',
  title: 'Example Series',
  href: 'https://warhammertv.com/series/101',
};

// Without a declared episode count, completeness rests on the feeds alone.
function seriesWithFeeds(...extraFeeds) {
  const payload = structuredClone(seriesPayload);
  delete payload.screenEntry.extensions.episode_count;
  payload.serverLoadedFeeds.push(...extraFeeds.map((feed) => ({ feed })));
  return payload;
}

function missingSeason(season) {
  return {
    statusCode: 404,
    message: 'Season not found',
    _feedPath: `https://zapp-gw.web.app/beacon/series/101/seasons/${season}`,
    _webLink: `/series/101?season=${season}`,
  };
}

async function temporaryCatalog(context, seed = previousSeed) {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'wtv-catalog-'));
  context.after(() => fs.rm(directory, { recursive: true, force: true }));
  const catalogPath = path.join(directory, 'catalog.json');
  await fs.writeFile(catalogPath, JSON.stringify(seed));
  return catalogPath;
}

test('rebuilds the seed from the homepage, the previous seed, and each series page', async (context) => {
  const catalogPath = await temporaryCatalog(context);
  const fetch = fakeFetch({
    101: seriesPayload,
    25751: paintingDeskPayload,
    303: { serverLoadedFeeds: [] },
  });

  const first = await refreshCatalog({
    fetch,
    catalogPath,
    now: () => new Date('2026-09-20T12:00:00Z'),
    log: quietLog,
  });
  const written = JSON.parse(await fs.readFile(catalogPath, 'utf8'));

  assert.equal(first.written, true);
  assert.equal(written.updatedAt, '2026-09-20T12:00:00.000Z');
  assert.deepEqual(written.videos, []);
  assert.deepEqual(written.series, [
    {
      id: '101',
      title: 'Example Series',
      lastKnownVideoCount: 2,
      videoCountIsExact: true,
      releaseDate: '2025-01-10',
      year: 2025,
    },
    { id: '25751', title: 'Painting Desk', lastKnownVideoCount: 26, videoCountIsExact: true, year: 2025 },
  ]);
  assert.deepEqual(first.dropped, ['303 (Gone Series)']);
  assert.deepEqual(first.summary.added, ['101 (Example Series)']);

  const second = await refreshCatalog({
    fetch,
    catalogPath,
    now: () => new Date('2026-09-21T12:00:00Z'),
    log: quietLog,
  });
  assert.equal(second.written, false);
  assert.equal(JSON.parse(await fs.readFile(catalogPath, 'utf8')).updatedAt, '2026-09-20T12:00:00.000Z');
});

test('a season that does not exist leaves a fully listed series complete', async (context) => {
  const payload = seriesWithFeeds(missingSeason(2), missingSeason(3));

  const { partial, count, episodes, usable } = normalizeSeriesPayload(payload, seriesItem);
  assert.deepEqual(
    { partial, count, titles: episodes.map((episode) => episode.title), usable },
    { partial: false, count: 2, titles: ['Example Battle', 'Example Reinforcements'], usable: true },
  );

  const { catalog } = await refreshCatalog({
    fetch: fakeFetch({ 101: payload, 25751: paintingDeskPayload, 303: { serverLoadedFeeds: [] } }),
    catalogPath: await temporaryCatalog(context),
    log: quietLog,
  });
  const record = catalog.series.find((series) => series.id === '101');
  assert.deepEqual([record.lastKnownVideoCount, record.videoCountIsExact], [2, true]);
});

test('a season that failed to load keeps its series incomplete', () => {
  const failures = {
    'feed error': { error: 'Feed unavailable' },
    'server error': { statusCode: 503, message: 'Service Unavailable' },
    'server error with the missing-season message': { statusCode: 500, message: 'Season not found' },
    'another 404': { statusCode: 404, message: 'Not Found' },
  };
  const incomplete = Object.entries(failures)
    .filter(([, feed]) => normalizeSeriesPayload(seriesWithFeeds(missingSeason(3), feed), seriesItem).partial)
    .map(([name]) => name);

  assert.deepEqual(incomplete, Object.keys(failures));
});

test('leaves the seed untouched when a series page cannot be fetched', async (context) => {
  const catalogPath = await temporaryCatalog(context);
  const site = fakeFetch({ 25751: paintingDeskPayload, 303: paintingDeskPayload });
  const fetch = async (url) =>
    new URL(url).pathname.startsWith('/series/101')
      ? new Response('Unexpected Server Error', { status: 500 })
      : site(url);

  await assert.rejects(
    refreshCatalog({ fetch, catalogPath, log: quietLog }),
    /Series 101 could not be fetched: HTTP 500/,
  );
  assert.deepEqual(JSON.parse(await fs.readFile(catalogPath, 'utf8')), previousSeed);
});
