import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fixtureDocument, homePayload, paintingDeskPayload, seriesPayload } from './fixtures.js';
import { HOME_ROUTE, SERIES_ROUTE, SINGLE_FETCH_CONTENT_TYPE, singleFetchBody, sitePage } from './single-fetch.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const artworkDocument =
  '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="90"><rect width="160" height="90" fill="#345"/></svg>';
// The suite runs a bundle built with `tests/browser/catalog.fixture.json` so its collections and
// counts do not change when the refreshed seed in `src/data/catalog.json` does.
export const testUserscriptPath = path.join(root, 'dist', 'WarhammerTV-Redux.test.user.js');

const seriesPayloads = { '/series/101': seriesPayload, '/series/25751': paintingDeskPayload };

const isHomeDataUrl = (url) => url.pathname === '/_root.data' && url.searchParams.get('_routes') === HOME_ROUTE;

export async function routeHomeData(page, payload) {
  await page.route(isHomeDataUrl, (route) =>
    route.fulfill({ contentType: SINGLE_FETCH_CONTENT_TYPE, body: singleFetchBody(HOME_ROUTE, payload) }),
  );
}

export async function installWarhammerRoutes(page) {
  await page.route('**/*', async (route) => {
    const request = route.request();
    const url = new URL(request.url());

    if (!['warhammertv.com', 'www.warhammertv.com'].includes(url.hostname)) {
      await route.abort();
      return;
    }
    if (request.resourceType() === 'document') {
      await route.fulfill({ status: 200, contentType: 'text/html', body: fixtureDocument });
      return;
    }
    // The site ignores an unknown query, so the old `?_data=` addresses answer with the page too.
    if (url.pathname === '/' || url.pathname in seriesPayloads) {
      const body =
        url.pathname === '/' ? sitePage(HOME_ROUTE, homePayload) : sitePage(SERIES_ROUTE, seriesPayloads[url.pathname]);
      await route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body });
      return;
    }
    if (url.pathname.startsWith('/art/')) {
      await route.fulfill({ status: 200, contentType: 'image/svg+xml', body: artworkDocument });
      return;
    }
    await route.abort();
  });
  await routeHomeData(page, homePayload);
}

export async function injectUserscript(page) {
  await page.addScriptTag({ path: testUserscriptPath });
}

export async function openFixture(page, pathname = '/') {
  await page.goto(`https://warhammertv.com${pathname}`, { waitUntil: 'domcontentloaded' });
  await injectUserscript(page);
}

export async function waitForCatalog(page) {
  await page.getByRole('button', { name: 'Details for Brush Control' }).waitFor();
}
