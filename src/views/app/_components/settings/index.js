import { actionButton, createImage, iconButton, setImage, setText } from '../../../../components/icons.js';
import { COLLECTION_SORT_ENTRIES, sortEntries } from '../../../../components/navbar.js';
import { readImportFile } from '../../../../features/import-export.js';
import { LOADING_SCREENS } from '../../../../features/loading-screens.js';
import { readStore } from '../../../../state/store.js';
import { makeElement } from '../../../../utils/dom.js';
import { dateText } from '../../../../utils/url.js';
import {
  accentPicker,
  checkRadio,
  layoutPicker,
  preferenceSwitch,
  settingRow,
  settingSelect,
  settingStack,
} from './controls.js';
import { HELP_PAGES } from './help-pages.js';

const GROUPS = [
  ['display', 'Display', 'palette'],
  ['lists', 'Your Lists', 'bookmark'],
  ['catalog', 'Catalog', 'film'],
  ['help', 'Help and About', 'info'],
];
// Each list with the time stamp of its entries and what one entry is called.
const LISTS = [
  ['saved', 'Watchlist', 'savedAt', 'title', ''],
  ['watched', 'Watched', 'watchedAt', 'title', ''],
  ['opened', 'Continue Watching', 'openedAt', 'video', ', from the last 50 you opened'],
];
const LIST_IMAGES = 3;
const HELP_IMAGES = 6;

const countText = (count, noun) => `${count.toLocaleString()} ${noun}${count === 1 ? '' : 's'}`;
const sectionHeading = (text) => makeElement('h4', 'whtv-settings-heading', text);

/**
 * The settings window: a menu of four groups and one short page for each. Every control shows the
 * current state through an update function, which `updateSettings` runs after the catalog renders.
 */
export function createSettingsDialog(context) {
  const { state } = context;
  let updates = [];

  function displayGroup() {
    const accent = accentPicker();
    const layout = layoutPicker();
    const banner = preferenceSwitch('whtv-setting-hero', 'showHero');
    const loading = settingSelect('whtv-setting-loading', { preference: 'loadingScreen' }, LOADING_SCREENS);
    const order = settingSelect('whtv-setting-sort', { filter: 'sort' }, sortEntries(false));
    const collectionOrder = settingSelect(
      'whtv-setting-collections',
      { filter: 'collectionSort' },
      COLLECTION_SORT_ENTRIES,
    );
    updates.push(() => {
      checkRadio(accent, state.accent);
      checkRadio(layout, state.view);
      banner.checked = state.showHero;
      loading.select.value = state.loadingScreen;
      order.select.value = state.sort;
      collectionOrder.select.value = state.collectionSort;
    });
    return [
      settingStack('whtv-setting-accent', 'Accent Color', accent),
      settingStack('whtv-setting-layout', 'Video Layout', layout),
      settingRow('Featured Banner', 'The large picture at the top of a page.', [banner], { labelFor: banner.id }),
      settingRow('Loading Screen', 'What you see after you click a video, until its player opens.', [loading.box], {
        labelFor: loading.select.id,
      }),
      settingRow('Order of Videos', 'In lists of videos. A series keeps the order of its episodes.', [order.box], {
        labelFor: order.select.id,
      }),
      settingRow('Order of Collections', 'In the sidebar and on Home.', [collectionOrder.box], {
        labelFor: collectionOrder.select.id,
      }),
      settingRow('Reset Display', 'Puts back the settings above. Your lists stay as they are.', [
        actionButton('reset-display', 'Reset', 'undo'),
      ]),
    ];
  }

  /** The artwork of the entries added last. An opened video is stored without its artwork, so the catalog supplies it. */
  function latestImages(entries, store) {
    let known = null;
    const knownImage = (entry) => {
      known ||= new Map(context.knownItems(store).map((item) => [item.href, item.image]));
      return known.get(entry.href);
    };
    return entries
      .slice(0, LIST_IMAGES * 2)
      .map((entry) => entry.snapshot?.image || knownImage(entry))
      .filter(Boolean)
      .slice(0, LIST_IMAGES);
  }

  function listRow([bucket, name, stamp, noun, note]) {
    const clear = actionButton('clear-list', 'Clear', '');
    clear.dataset.list = bucket;
    clear.setAttribute('aria-label', `Clear ${name}`);
    const thumbs = makeElement('div', 'whtv-setting-thumbs');
    const images = Array.from({ length: LIST_IMAGES }, () => createImage('', false));
    thumbs.append(...images);
    const row = settingRow(name, 'Empty', [thumbs, clear]);
    const help = row.querySelector('.whtv-setting-help');
    let shown = '';
    updates.push((store) => {
      const entries = Object.values(store[bucket])
        .filter(Boolean)
        .sort((a, b) => Number(b[stamp] || 0) - Number(a[stamp] || 0));
      setText(help, entries.length ? `${countText(entries.length, noun)}${note}` : 'Empty');
      clear.hidden = !entries.length;
      thumbs.hidden = !entries.length;
      // Finding artwork reads the whole catalog, so it waits for a change in the latest entries.
      const latest = entries
        .slice(0, LIST_IMAGES * 2)
        .map((entry) => entry.href)
        .join();
      if (latest === shown) return;
      shown = latest;
      const urls = latestImages(entries, store);
      images.forEach((image, index) => setImage(image, urls[index]));
    });
    return row;
  }

  function listsGroup() {
    const preview = makeElement('div', 'whtv-import-preview');
    preview.dataset.importPreview = 'true';
    preview.setAttribute('role', 'status');
    preview.hidden = true;
    const file = makeElement('input');
    file.type = 'file';
    file.accept = '.json,application/json';
    file.hidden = true;
    file.dataset.importFile = 'true';
    file.addEventListener('change', async () => {
      const chosen = file.files?.[0];
      // Cleared so that choosing the same file again, once corrected, still counts as a change.
      file.value = '';
      await readImportFile(state, chosen, preview);
      preview.scrollIntoView({ block: 'nearest' });
    });
    return [
      ...LISTS.map(listRow),
      sectionHeading('Backup'),
      settingRow(
        'Save a Backup',
        'Puts your Watchlist, Watched, and display settings in a file. Your lists live in this browser only, and clearing its data clears them.',
        [actionButton('export', 'Export', 'download')],
      ),
      settingRow(
        'Add From a Backup',
        'Brings lists back, or moves them here from another browser. You see what the file holds before anything changes.',
        [actionButton('import', 'Choose File', 'upload')],
      ),
      preview,
      file,
    ];
  }

  function hideImportPreview() {
    state.refs.dialog.querySelector('[data-import-preview]').hidden = true;
  }

  function catalogStatus() {
    if (state.isCheckingCatalog) return 'Checking Warhammer TV…';
    if (state.apiStatus === 'failed') return 'Warhammer TV could not be reached, so new videos may be missing.';
    const updatedAt = context.catalog.updatedAt();
    return updatedAt ? `Updated ${new Date(updatedAt).toLocaleDateString(undefined, { dateStyle: 'medium' })}` : '';
  }

  function catalogGroup() {
    const size = settingRow(' ', ' ', [
      actionButton('check-catalog', 'Check for New Videos', 'refresh', 'whtv-button whtv-primary'),
    ]);
    const status = size.querySelector('.whtv-setting-help');
    status.setAttribute('role', 'status');
    const newest = settingRow('Newest Video', ' ');
    updates.push(() => {
      const videos = context.allVideoItems();
      setText(
        size.querySelector('.whtv-setting-title'),
        `${countText(videos.length, 'video')} in ${countText(context.knownSeriesItems().length, 'collection')}`,
      );
      setText(status, catalogStatus());
      const latest = videos.reduce(
        (best, item) => ((item.releaseDate || '') > (best?.releaseDate || '') ? item : best),
        null,
      );
      newest.hidden = !latest;
      if (latest)
        setText(newest.querySelector('.whtv-setting-help'), `${latest.title}, ${dateText(latest.releaseDate)}`);
    });
    return [
      size,
      newest,
      settingRow(
        'Where It Comes From',
        'Redux starts with a built-in list of videos and adds what it finds on Warhammer TV as you browse.',
      ),
      sectionHeading('Something Looks Wrong?'),
      settingRow('Missing Images', 'Each collection loads its images again when you open it.', [
        actionButton('refresh-artwork', 'Load Images Again', 'image'),
      ]),
      settingRow('Wrong Episode Counts', 'Redux keeps a count for six hours. This checks them now.', [
        actionButton('clear-count-cache', 'Count Again', 'refresh'),
      ]),
    ];
  }

  /** Images for the help pictures. They keep the first artwork the catalog has, so that none changes while you read. */
  function helpArtwork() {
    const images = [];
    let urls = [];
    updates.push(() => {
      if (urls.length === HELP_IMAGES) return;
      const known = [...context.knownSeriesItems(), ...context.allVideoItems()].map((item) => item.image);
      urls = [...new Set([...urls, ...known.filter(Boolean)])].slice(0, HELP_IMAGES);
      images.forEach(([image, index]) => setImage(image, urls[index % urls.length]));
    });
    return (index) => {
      const image = createImage('whtv-help-art');
      images.push([image, index]);
      return image;
    };
  }

  function helpGroup() {
    const artwork = helpArtwork();
    const pages = makeElement('div', 'whtv-segment');
    pages.setAttribute('role', 'group');
    pages.setAttribute('aria-label', 'Help Pages');
    const bodies = HELP_PAGES.map(([id, label, build], index) => {
      const button = actionButton('help-page', label);
      button.dataset.page = id;
      button.setAttribute('aria-pressed', String(index === 0));
      pages.append(button);
      const body = makeElement('div');
      body.dataset.helpPage = id;
      body.hidden = index > 0;
      body.append(...build(artwork));
      return body;
    });
    return { pages, bodies };
  }

  function showHelpPage(id) {
    const { dialog } = state.refs;
    dialog.querySelectorAll('[data-help-page]').forEach((body) => {
      body.hidden = body.dataset.helpPage !== id;
    });
    dialog.querySelectorAll('[data-action="help-page"]').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.page === id));
    });
    dialog.querySelector('#whtv-settings-help .whtv-settings-body').scrollTop = 0;
  }

  /** Show one group and select its tab. A button inside another group can lead here, so the tab takes the focus. */
  function showSettingsGroup(id) {
    const { dialog } = state.refs;
    dialog.querySelectorAll('[role="tabpanel"]').forEach((panel) => {
      panel.hidden = panel.id !== `whtv-settings-${id}`;
    });
    dialog.querySelectorAll('[role="tab"]').forEach((tab) => {
      const isSelected = tab.dataset.group === id;
      tab.setAttribute('aria-selected', String(isSelected));
      tab.tabIndex = isSelected ? 0 : -1;
      if (isSelected) tab.focus({ preventScroll: true });
    });
  }

  function groupMenu() {
    const menu = makeElement('div', 'whtv-settings-menu');
    const title = makeElement('h2', '', 'Settings');
    title.id = 'whtv-dialog-title';
    const list = makeElement('div', 'whtv-settings-tabs');
    list.setAttribute('role', 'tablist');
    list.setAttribute('aria-labelledby', title.id);
    GROUPS.forEach(([id, label, iconName], index) => {
      const tab = actionButton('settings-group', label, iconName, 'whtv-navbutton');
      tab.id = `whtv-settings-tab-${id}`;
      tab.dataset.group = id;
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-controls', `whtv-settings-${id}`);
      tab.setAttribute('aria-selected', String(index === 0));
      tab.tabIndex = index === 0 ? 0 : -1;
      // The tabs of a phone have room for one word or two short ones.
      if (id === 'help')
        tab.querySelector('span').replaceChildren('Help', makeElement('span', 'whtv-settings-tab-rest', ' and About'));
      list.append(tab);
    });
    list.addEventListener('keydown', (event) => {
      const ids = GROUPS.map(([id]) => id);
      const index = ids.indexOf(event.target.dataset.group);
      const next = {
        ArrowDown: index + 1,
        ArrowRight: index + 1,
        ArrowUp: index - 1,
        ArrowLeft: index - 1,
        Home: 0,
        End: -1,
      }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      showSettingsGroup(ids.at(next % ids.length));
    });
    menu.append(title, list, makeElement('p', '', 'Everything here is saved in this browser only.'));
    return menu;
  }

  function openSettings(trigger) {
    state.detailId = '';
    state.settingsOpen = true;
    state.pendingImport = null;
    state.dialogTrigger = trigger || document.activeElement;
    updates = [];
    const body = makeElement('div', 'whtv-settings');
    body.append(groupMenu());
    const help = helpGroup();
    const rows = { display: displayGroup(), lists: listsGroup(), catalog: catalogGroup(), help: help.bodies };
    GROUPS.forEach(([id, label], index) => {
      const panel = makeElement('section', 'whtv-settings-panel');
      panel.id = `whtv-settings-${id}`;
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', `whtv-settings-tab-${id}`);
      panel.hidden = index > 0;
      const head = makeElement('div', 'whtv-settings-head');
      head.append(makeElement('h3', '', label));
      if (id === 'help') head.append(help.pages);
      const content = makeElement('div', 'whtv-settings-body');
      content.append(...rows[id]);
      panel.append(head, content);
      body.append(panel);
    });
    updateSettings();
    context.presentDialog(iconButton('close-dialog', 'Close Settings', 'close', 'whtv-dialogclose'), body);
  }

  /** Bring the open window in line with the state and the stored lists. */
  function updateSettings() {
    const store = readStore();
    updates.forEach((update) => update(store));
  }

  return { openSettings, updateSettings, showSettingsGroup, showHelpPage, hideImportPreview };
}
