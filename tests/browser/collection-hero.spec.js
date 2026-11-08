// Realistic failure: opening a collection painted its banner from the episodes the homepage
// already knew, then swapped to a different episode's artwork when the collection's own episode
// list arrived. The banner artwork also appeared at once instead of fading in over a placeholder.
import { expect, test } from '@playwright/test';
import { artworkHref, homePayload, seriesPayload } from './fixtures.js';
import { installWarhammerRoutes, openFixture } from './harness.js';

const artworkMedia = (id) => [{ type: 'image', media_item: [{ key: 'image_base', src: artworkHref(id) }] }];

test.beforeEach(async ({ page }) => {
  await installWarhammerRoutes(page);
});

test('holds the collection banner until its episode list settles, then shows one artwork', async ({ page }) => {
  // The homepage knows episode 201 with artwork; the collection's own list adds a newer episode 202.
  const home = structuredClone(homePayload);
  home.serverLoadedFeeds[0].feed.entry[2].media_group = artworkMedia(201);
  await page.route(
    (url) => url.searchParams.get('_data') === 'routes/_index',
    (route) => route.fulfill({ json: home }),
  );
  const collection = structuredClone(seriesPayload);
  collection.serverLoadedFeeds[0].feed.entry.forEach((entry, index) => {
    entry.media_group = artworkMedia(entry.id);
    entry.extensions.release_date = `2025-0${index + 2}-01`;
  });
  let releaseCollection;
  await page.route('**/series/101', async (route) => {
    await new Promise((resolve) => {
      releaseCollection = resolve;
    });
    await route.fulfill({ json: collection });
  });
  let releaseArtwork;
  await page.route('**/art/202.svg', async (route) => {
    await new Promise((resolve) => {
      releaseArtwork = resolve;
    });
    await route.fallback();
  });

  await openFixture(page);
  const hero = page.locator('.whtv-hero');
  const heroImage = hero.locator('.whtv-heroimg');
  await page
    .getByRole('navigation', { name: 'Collections on this page' })
    .getByRole('button', { name: /^Example Series/ })
    .click();
  await heroImage.evaluate((image) => {
    window.heroSources = [];
    new MutationObserver(() => window.heroSources.push(image.getAttribute('src'))).observe(image, {
      attributeFilter: ['src'],
    });
  });

  await expect.poll(() => Boolean(releaseCollection)).toBe(true);
  await expect(hero).toHaveAttribute('data-loading', 'true');
  releaseCollection();

  await expect(hero.locator('.whtv-herotitle')).toHaveText('Example Reinforcements');
  await expect.poll(() => Boolean(releaseArtwork)).toBe(true);
  // Until its artwork decodes, the banner shows the loading placeholder, not an empty image.
  await expect(hero).toHaveAttribute('data-image-loading', 'true');
  await expect(heroImage).toHaveCSS('opacity', '0');
  releaseArtwork();
  await expect(hero).not.toHaveAttribute('data-image-loading', 'true');
  await expect(heroImage).toHaveCSS('opacity', '1');
  expect(await page.evaluate(() => window.heroSources)).toEqual([artworkHref(202)]);
});

test('holds the collection grid until its episode list settles, then paints each card once', async ({ page }) => {
  // The homepage gives episode 201 one artwork; the collection's own list gives it another.
  const home = structuredClone(homePayload);
  home.serverLoadedFeeds[0].feed.entry[2].media_group = artworkMedia(201);
  await page.route(
    (url) => url.searchParams.get('_data') === 'routes/_index',
    (route) => route.fulfill({ json: home }),
  );
  const collection = structuredClone(seriesPayload);
  collection.serverLoadedFeeds[0].feed.entry[0].media_group = artworkMedia('201-collection');
  let releaseCollection;
  await page.route('**/series/101', async (route) => {
    await new Promise((resolve) => {
      releaseCollection = resolve;
    });
    await route.fulfill({ json: collection });
  });

  await openFixture(page);
  await page
    .getByRole('navigation', { name: 'Collections on this page' })
    .getByRole('button', { name: /^Example Series/ })
    .click();

  // While the list loads, skeleton cards stand in for the grid, so the homepage artwork never shows.
  await expect.poll(() => Boolean(releaseCollection)).toBe(true);
  await expect(page.locator('.whtv-grid')).toBeHidden();
  await expect(page.locator('.whtv-grid-skeleton')).toBeVisible();
  releaseCollection();

  await expect(page.locator('.whtv-grid')).toBeVisible();
  await expect(page.locator('.whtv-grid-skeleton')).toBeHidden();
  const battle = page.locator('.whtv-card:not([hidden])', { hasText: 'Example Battle' });
  await expect(battle.locator('.whtv-card-img')).toHaveAttribute('src', artworkHref('201-collection'));
});
