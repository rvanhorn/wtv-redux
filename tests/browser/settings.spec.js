// The viewer's lists exist only in this browser's storage, so whatever Settings loses is gone for good.
// Realistic failures, each with the requirement it breaks:
// - Clearing one list empties another, or its Undo drops what another tab added in the meantime.
//   A list is cleared on its own, and Undo brings back every entry.
// - Full or blocked storage refuses the write, yet the change is announced as done.
//   A refused write changes nothing and says so.
// - An import replaces the lists, or its Undo removes entries that were there before.
//   An import only adds, only once confirmed, and Undo restores the lists and the display settings.
// - Half of a broken file is applied, or the file chosen before it still can be.
//   An invalid file changes nothing.
// - An export leaves something out, which shows only when the backup is needed.
//   An exported file restores both lists and every display setting.
import { buffer } from 'node:stream/consumers';
import { expect, test } from '@playwright/test';
import { injectUserscript, installWarhammerRoutes, waitForCatalog } from './harness.js';

const STORAGE_KEY = 'whtv-better-ui';
const BACKUP_NAME = 'WarhammerTV-lists.json';

function listEntry(id, title, stamp, time) {
  const selfLink = `https://zapp-gw.web.app/beacon/video-preload/${id}/streams/${id}`;
  const href = `https://warhammertv.com/player?self-link=${encodeURIComponent(selfLink)}`;
  const key = `video:${id}:${id}`;
  return { [key]: { title, href, [stamp]: time, snapshot: { id: key, href, title, year: 2025, duration: '24 min' } } };
}

const viewerStore = {
  schemaVersion: 3,
  saved: {
    ...listEntry(201, 'Example Battle', 'savedAt', 1750000001000),
    ...listEntry(202, 'Example Reinforcements', 'savedAt', 1750000002000),
  },
  watched: listEntry(400, 'Painting Desk Video 1', 'watchedAt', 1750000003000),
  opened: listEntry(401, 'Painting Desk Video 2', 'openedAt', 1750000004000),
  prefs: {
    sort: 'year',
    view: 'compact',
    showHero: false,
    accent: 'crimson',
    collectionSort: 'alphabetical',
    loadingScreen: 'classic',
    playerQuality: '1080',
    playerSpeed: 1.5,
  },
};

const backup = {
  format: 'whtv-redux',
  version: 2,
  exportedAt: '2025-07-01T00:00:00.000Z',
  saved: {
    // Already in the viewer's Watchlist, saved again later.
    ...listEntry(202, 'Example Reinforcements', 'savedAt', 1751000000000),
    ...listEntry(402, 'Painting Desk Video 3', 'savedAt', 1751000001000),
  },
  watched: listEntry(403, 'Painting Desk Video 4', 'watchedAt', 1751000002000),
  prefs: {
    sort: 'alphabetical',
    view: 'list',
    showHero: true,
    accent: 'ultramarine',
    collectionSort: 'updated',
    loadingScreen: 'doors',
  },
};

const storedLists = (page) =>
  page.evaluate((key) => {
    const { saved, watched, opened, prefs } = JSON.parse(localStorage.getItem(key));
    return { saved, watched, opened, prefs };
  }, STORAGE_KEY);

const listsOf = ({ saved, watched, opened, prefs }) => ({ saved, watched, opened, prefs });

const hrefsOf = (list) =>
  Object.values(list)
    .map((entry) => entry.href)
    .sort();

/** Opens the app on a browser that holds `store`, or on an empty one, and shows Your Lists in Settings. */
async function openYourLists(page, store) {
  await installWarhammerRoutes(page);
  await page.goto('https://warhammertv.com/#whtv-browse', { waitUntil: 'domcontentloaded' });
  if (store)
    await page.evaluate(([key, value]) => localStorage.setItem(key, value), [STORAGE_KEY, JSON.stringify(store)]);
  await injectUserscript(page);
  await waitForCatalog(page);
  await page.getByRole('button', { name: 'Settings' }).first().click();
  const settings = page.getByRole('dialog', { name: 'Settings' });
  await settings.getByRole('tab', { name: 'Your Lists' }).click();
  return settings;
}

const chooseFile = (settings, content) =>
  settings.locator('[data-import-file]').setInputFiles({
    name: BACKUP_NAME,
    mimeType: 'application/json',
    buffer: Buffer.isBuffer(content) ? content : Buffer.from(JSON.stringify(content)),
  });

const refuseStorageWrites = (page) =>
  page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
    };
  });

async function expectRefusal(page) {
  const toast = page.locator('.whtv-toast');
  await expect(toast.getByRole('status')).toContainText('could not be saved');
  await expect(toast.getByRole('button', { name: 'Undo' })).toBeHidden();
  expect(await storedLists(page)).toEqual(listsOf(viewerStore));
}

/** The viewer's display settings and those of the backup, as each shows in the running app. */
async function expectViewerDisplay(page) {
  await expect(page.locator('#whtv-redux-app')).toHaveAttribute('data-accent', 'crimson');
  await expect(page.locator('.whtv-grid')).toHaveAttribute('data-view', 'compact');
  await expect(page.locator('.whtv-hero')).toBeHidden();
  await expect(page.locator('.whtv-grid .whtv-card:not([hidden])').first()).not.toContainText('Brush Control');
  await expect(page.locator('.whtv-collection-label').first()).toHaveText('Example Series');
  await expect(page.getByLabel('Loading Screen')).toHaveValue('classic');
}

async function expectBackupDisplay(page) {
  await expect(page.locator('#whtv-redux-app')).toHaveAttribute('data-accent', 'ultramarine');
  await expect(page.locator('.whtv-grid')).toHaveAttribute('data-view', 'list');
  await expect(page.locator('.whtv-hero')).toBeVisible();
  await expect(page.locator('.whtv-grid .whtv-card:not([hidden])').first()).toContainText('Brush Control');
  await expect(page.locator('.whtv-collection-label').first()).toHaveText('Painting Desk');
  await expect(page.getByLabel('Loading Screen')).toHaveValue('doors');
}

test('clears one list at a time, and Undo keeps what another tab added since', async ({ page, context }) => {
  const settings = await openYourLists(page, viewerStore);
  const otherTab = await context.newPage();
  await installWarhammerRoutes(otherTab);
  await otherTab.goto('https://warhammertv.com/', { waitUntil: 'domcontentloaded' });

  const expected = listsOf(viewerStore);
  for (const [name, bucket, stamp] of [
    ['Watchlist', 'saved', 'savedAt'],
    ['Watched', 'watched', 'watchedAt'],
    ['Continue Watching', 'opened', 'openedAt'],
  ]) {
    const clear = settings.getByRole('button', { name: `Clear ${name}`, exact: true });
    await clear.click();
    await expect.poll(() => storedLists(otherTab), name).toEqual({ ...expected, [bucket]: {} });
    await expect(settings).toBeVisible();
    await expect(clear).toBeHidden();

    const added = listEntry(410, 'Painting Desk Video 11', stamp, 1752000000000);
    await otherTab.evaluate(
      ([key, list, entries]) => {
        const store = JSON.parse(localStorage.getItem(key));
        Object.assign(store[list], entries);
        localStorage.setItem(key, JSON.stringify(store));
      },
      [STORAGE_KEY, bucket, added],
    );
    await page.locator('.whtv-toast').getByRole('button', { name: 'Undo' }).click();
    expected[bucket] = { ...expected[bucket], ...added };
    await expect.poll(() => storedLists(page), name).toEqual(expected);
  }
});

test('keeps a list when storage refuses to clear it', async ({ page }) => {
  const settings = await openYourLists(page, viewerStore);
  await refuseStorageWrites(page);

  const clear = settings.getByRole('button', { name: 'Clear Watchlist', exact: true });
  await clear.click();
  await expectRefusal(page);
  await expect(clear).toBeVisible();
});

test('keeps the lists and the display when storage refuses an import', async ({ page }) => {
  const settings = await openYourLists(page, viewerStore);
  await refuseStorageWrites(page);

  await chooseFile(settings, backup);
  await settings.getByRole('button', { name: 'Add to My Lists' }).click();
  await expectRefusal(page);
  await expectViewerDisplay(page);
});

test('imports a backup only once confirmed, and Undo restores what was there', async ({ page }) => {
  const settings = await openYourLists(page, viewerStore);
  await expectViewerDisplay(page);
  const confirm = settings.getByRole('button', { name: 'Add to My Lists' });

  await chooseFile(settings, backup);
  await expect(confirm).toBeVisible();
  expect(await storedLists(page)).toEqual(listsOf(viewerStore));
  await expectViewerDisplay(page);
  await settings.getByRole('button', { name: 'Cancel' }).click();
  await expect(confirm).toBeHidden();
  expect(await storedLists(page)).toEqual(listsOf(viewerStore));

  await chooseFile(settings, backup);
  await confirm.click();
  await expectBackupDisplay(page);
  const imported = await storedLists(page);
  expect(hrefsOf(imported.saved)).toEqual(hrefsOf({ ...viewerStore.saved, ...backup.saved }));
  expect(hrefsOf(imported.watched)).toEqual(hrefsOf({ ...viewerStore.watched, ...backup.watched }));
  expect(imported.opened).toEqual(viewerStore.opened);
  // A backup holds no player choices, so this computer's stay.
  expect(imported.prefs).toEqual({ ...backup.prefs, playerQuality: '1080', playerSpeed: 1.5 });

  await page.locator('.whtv-toast').getByRole('button', { name: 'Undo' }).click();
  await expect.poll(() => storedLists(page)).toEqual(listsOf(viewerStore));
  await expectViewerDisplay(page);
});

test('keeps each display setting that the imported file does not hold', async ({ page }) => {
  const settings = await openYourLists(page, viewerStore);
  const { prefs: _prefs, ...listsOnly } = backup;

  await chooseFile(settings, listsOnly);
  await settings.getByRole('button', { name: 'Add to My Lists' }).click();
  await expect
    .poll(async () => hrefsOf((await storedLists(page)).watched))
    .toEqual(hrefsOf({ ...viewerStore.watched, ...backup.watched }));
  expect((await storedLists(page)).prefs).toEqual(viewerStore.prefs);
  await expectViewerDisplay(page);

  // A backup from before the loading screen was a setting holds the others only.
  const { loadingScreen: _loadingScreen, ...olderPrefs } = backup.prefs;
  await chooseFile(settings, { ...backup, prefs: olderPrefs });
  await settings.getByRole('button', { name: 'Add to My Lists' }).click();
  await expect
    .poll(async () => (await storedLists(page)).prefs)
    .toEqual({ ...viewerStore.prefs, ...olderPrefs, loadingScreen: 'classic' });
  await expect(page.getByLabel('Loading Screen')).toHaveValue('classic');
});

test('refuses a file that lacks a list, also after a valid one was chosen', async ({ page }) => {
  const settings = await openYourLists(page, viewerStore);
  const confirm = settings.getByRole('button', { name: 'Add to My Lists' });
  await chooseFile(settings, backup);
  await expect(confirm).toBeVisible();

  const { watched: _watched, ...withoutWatched } = backup;
  await chooseFile(settings, withoutWatched);
  await expect(settings.getByRole('alert')).toHaveText(/\S/);
  await expect(confirm).toBeHidden();
  expect(await storedLists(page)).toEqual(listsOf(viewerStore));
  await expectViewerDisplay(page);
});

test('restores both lists and every display setting from an exported file', async ({ page, browser }) => {
  const settings = await openYourLists(page, viewerStore);
  const downloading = page.waitForEvent('download');
  await settings.getByRole('button', { name: 'Export', exact: true }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe(BACKUP_NAME);
  const exported = await buffer(await download.createReadStream());

  const emptyBrowser = await browser.newContext();
  const newPage = await emptyBrowser.newPage();
  const newSettings = await openYourLists(newPage);
  await chooseFile(newSettings, exported);
  await newSettings.getByRole('button', { name: 'Add to My Lists' }).click();
  await expectViewerDisplay(newPage);
  const restored = await storedLists(newPage);
  // The snapshot is a copy of catalog details, which an import cleans. The rest is the viewer's own.
  const ownFields = (list) =>
    Object.values(list).map(({ title, href, savedAt, watchedAt }) => ({ title, href, savedAt, watchedAt }));
  expect(ownFields(restored.saved)).toEqual(ownFields(viewerStore.saved));
  expect(ownFields(restored.watched)).toEqual(ownFields(viewerStore.watched));
  // Quality and speed belong to the computer they were chosen on, so a new one starts at the defaults.
  expect(restored.prefs).toEqual({ ...viewerStore.prefs, playerQuality: 'auto', playerSpeed: 1 });
  await emptyBrowser.close();
});
