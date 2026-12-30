import { makeElement } from '../utils/dom.js';
import { iconButton } from './icons.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const COG_TEETH = 12;

function shape(tagName, attributes, ...children) {
  const node = document.createElementNS(SVG_NS, tagName);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  node.append(...children);
  return node;
}

/** A toothed ring around the middle of the lock. */
function cogPath(outer, inner, hole) {
  const point = (radius, turn) => {
    const angle = turn * Math.PI * 2;
    return `${(Math.cos(angle) * radius).toFixed(1)} ${(Math.sin(angle) * radius).toFixed(1)}`;
  };
  const outline = Array.from({ length: COG_TEETH }, (_, tooth) =>
    [
      [inner, 0],
      [outer, 0.12],
      [outer, 0.42],
      [inner, 0.54],
    ].map(([radius, part]) => point(radius, (tooth + part) / COG_TEETH)),
  ).flat();
  return `M${outline.join('L')}ZM${hole} 0A${hole} ${hole} 0 1 0 ${-hole} 0A${hole} ${hole} 0 1 0 ${hole} 0Z`;
}

/** A bar across the seam, above or below the lock. Its half on this door slides back into a housing. */
function doorBolt(side, y) {
  const isLeft = side === 'left';
  return shape(
    'g',
    {},
    shape('rect', { class: 'whtv-lock-bolt', x: isLeft ? -104 : -4, y: y - 14, width: 108, height: 28 }),
    shape('rect', { class: 'whtv-lock-plate', x: isLeft ? -124 : 52, y: y - 24, width: 72, height: 48, rx: 4 }),
    shape('circle', { class: 'whtv-lock-rivet', cx: isLeft ? -88 : 88, cy: y, r: 7 }),
  );
}

/**
 * The lock in the middle of the closed doors. Each door holds a whole one and cuts it off at its edge, so
 * the two halves turn as one while the doors are shut and part with them.
 */
export function doorLock(side) {
  const rivets = [-1, 1].flatMap((x) =>
    [-1, 1].map((y) => shape('circle', { class: 'whtv-lock-rivet', cx: x * 124, cy: y * 72, r: 8 })),
  );
  return shape(
    'svg',
    { viewBox: '-180 -180 360 360', 'aria-hidden': 'true', class: 'whtv-door-lock' },
    doorBolt(side, -146),
    doorBolt(side, 146),
    shape('path', { class: 'whtv-lock-plate', d: 'M-172 -40L-116 -112H116L172 -40V40L116 112H-116L-172 40Z' }),
    ...rivets,
    shape('circle', { class: 'whtv-lock-well', r: 96 }),
    shape('path', { class: 'whtv-lock-cog', d: cogPath(90, 76, 60), 'fill-rule': 'evenodd' }),
    shape('path', { class: 'whtv-lock-seam', d: 'M0 -112V112' }),
    shape('circle', { class: 'whtv-lock-charge', r: 54, pathLength: 120 }),
    shape('circle', { class: 'whtv-lock-core', r: 44 }),
    shape('path', { class: 'whtv-lock-key', d: 'M-8 3A16 16 0 1 1 8 3L14 28H-14Z' }),
  );
}

function artwork(url) {
  const image = makeElement('img', 'whtv-loading-art');
  image.alt = '';
  image.decoding = 'sync';
  image.hidden = !url;
  image.addEventListener('error', () => {
    image.hidden = true;
  });
  if (url) image.src = url;
  return image;
}

function doors(image) {
  const pair = makeElement('div', 'whtv-doors');
  for (const side of ['left', 'right']) {
    const door = makeElement('div', `whtv-door whtv-door-${side}`);
    door.append(artwork(image), makeElement('div', 'whtv-door-stripes'), doorLock(side));
    pair.append(door);
  }
  pair.append(makeElement('div', 'whtv-door-light'));
  return [pair];
}

function classic(image) {
  const bar = makeElement('div', 'whtv-loading-bar');
  bar.append(makeElement('i'), makeElement('div', 'whtv-loading-line'), makeElement('i'), makeElement('i'));
  return [artwork(image), makeElement('div', 'whtv-loading-shade'), makeElement('div', 'whtv-loading-ring'), bar];
}

const PICTURES = { doors, classic };

/** The place of the clicked picture, as the change that lays the full artwork over it. */
function growthFrom({ left, top, width, height }) {
  const fullWidth = Math.max(innerWidth, (innerHeight * 16) / 9);
  const x = left + width / 2 - innerWidth / 2;
  const y = top + height / 2 - innerHeight / 2;
  return `translate(${x}px, ${y}px) scale(${width / fullWidth})`;
}

/** The loading screen `name` for a video. It is a modal window, so that it stands above any other. */
export function createLoadingScreen(name, { title, detail, image, from }) {
  const screen = makeElement('dialog', `whtv-loading whtv-loading-${name}`);
  screen.setAttribute('aria-label', title ? `Opening ${title}` : 'Opening the Video');
  screen.tabIndex = -1;
  if (from) screen.style.setProperty('--growth', growthFrom(from));
  const words = makeElement('div', 'whtv-loading-words');
  words.hidden = !title;
  words.append(makeElement('h2', '', title));
  if (detail) words.append(makeElement('p', '', detail));
  const back = iconButton('leave-loading', 'Back', 'left', 'whtv-loading-back');
  screen.append(...PICTURES[name](image), words, back);
  return { screen, back };
}
