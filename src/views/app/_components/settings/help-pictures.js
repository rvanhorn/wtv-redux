import { icon } from '../../../../components/icons.js';
import { doorLock } from '../../../../components/loading-screen.js';
import { makeElement } from '../../../../utils/dom.js';

const LIT_KEYS = new Set(['Esc', '/', 'Tab', 'Enter', '←', '↑', '↓', '→']);
const KEY_ROWS = [
  ['Esc', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '='],
  ['Tab', 'Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', '[', ']'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';', 'Enter'],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '/', '↑'],
  ['Space', '←', '↓', '→'],
];
// How many letter keys wide the larger keys are.
const KEY_WIDTHS = { Esc: 1.2, Tab: 1.4, Enter: 2.2, Space: 11 };
const EPISODES = 8;
const EPISODES_SEEN = 3;
// The artwork of each tile on the wall, so that no picture stands beside itself.
const WALL_ARTWORK = [3, 1, 4, 2, 4, 2, 3, 0, 0, 3, 2, 1];

function part(className, ...children) {
  const element = makeElement('span', className);
  element.append(...children);
  return element;
}

function drawing(className, ...children) {
  const element = makeElement('div', className);
  element.setAttribute('aria-hidden', 'true');
  element.append(...children);
  return element;
}

const choice = (label, isOn = false) => part(isOn ? 'whtv-lit' : '', ...(isOn ? [icon('check')] : []), label);

/** The features of the app, drawn with its own controls. `artwork(index)` returns an image of the catalog. */
export const FEATURE_PICTURES = {
  find: (artwork) =>
    drawing(
      'whtv-scene whtv-scene-find',
      artwork(0),
      part('whtv-scene-field', icon('search'), 'space marines', part('whtv-scene-caret')),
      part('whtv-scene-scopes', part('whtv-lit', 'All Videos'), part('', 'My Watchlist'), part('', 'Watched')),
    ),
  save: (artwork) =>
    drawing(
      'whtv-scene',
      artwork(3),
      part(
        'whtv-scene-bar',
        part('whtv-for-pointer whtv-pressed', icon('bookmark')),
        part('whtv-for-pointer', icon('check')),
        part('whtv-for-pointer', icon('info')),
        part('whtv-for-touch whtv-pressed', icon('more')),
      ),
    ),
  track: (artwork) =>
    drawing(
      'whtv-scene',
      artwork(2),
      part('whtv-scene-bar', part('whtv-pressed', icon('check'))),
      part(
        'whtv-scene-next',
        `Up Next: Episode ${EPISODES_SEEN + 1}`,
        part(
          'whtv-scene-steps',
          ...Array.from({ length: EPISODES }, (_, index) => part(index < EPISODES_SEEN ? 'whtv-pressed' : '')),
        ),
      ),
    ),
  hide: (artwork) =>
    drawing(
      'whtv-scene whtv-scene-hide',
      artwork(4),
      part(
        'whtv-scene-menu',
        makeElement('b', '', 'Viewing Status'),
        choice('Any Status'),
        choice('Unwatched', true),
        choice('Watched'),
      ),
    ),
  player: (artwork) =>
    drawing(
      'whtv-scene whtv-scene-player',
      artwork(1),
      part('whtv-scene-menu', choice('Automatic'), choice('1080p', true), choice('720p')),
      part('whtv-scene-controls', part('', icon('speed'), '1.25×'), part('', icon('settings'), '1080p')),
    ),
  loading: (artwork) =>
    drawing('whtv-scene whtv-scene-doors', artwork(5), part('', doorLock('left')), part('', doorLock('right'))),
};

/** A keyboard with the keys of the shortcuts lit. */
export function keyboardDrawing() {
  return drawing(
    'whtv-keyboard',
    ...KEY_ROWS.map((row) =>
      part(
        '',
        ...row.map((name) => {
          const key = part(LIT_KEYS.has(name) ? 'whtv-pressed' : '', name === 'Space' ? '' : name);
          key.style.flexGrow = KEY_WIDTHS[name] ?? 1;
          return key;
        }),
      ),
    ),
  );
}

export const wallOfCovers = (artwork) =>
  drawing('whtv-about-covers', ...WALL_ARTWORK.map((index) => part('', artwork(index))));
