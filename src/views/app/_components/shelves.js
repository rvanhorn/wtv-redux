import { createEpisodeRow, updateEpisodeRow } from '../../../components/episode-row.js';
import { actionButton, icon, setText } from '../../../components/icons.js';
import { renderMediaGrid } from '../../../components/media-grid.js';
import { shownMode } from '../../../features/search.js';
import { makeElement } from '../../../utils/dom.js';

const CARD_MIN_WIDTH = 240;
const COMPACT_CARD_MIN_WIDTH = 180;
const CARD_GAP = 20;
const MIN_COLUMNS = 2;
const LIST_PREVIEW = 4;

function createShelf(spec) {
  const section = makeElement('section', 'whtv-shelf');
  const head = makeElement('div', 'whtv-shelf-head');
  const heading = makeElement('h2');
  const note = makeElement('span', 'whtv-shelf-note');
  const more = actionButton('', '', '', 'whtv-shelf-more');
  const moreLabel = makeElement('span');
  more.append(moreLabel, icon('right'));
  head.append(heading, note, more);
  const grid = makeElement('div', spec.layout === 'episodes' ? 'whtv-episodes' : 'whtv-shelf-grid');
  section.append(head, grid);
  return { section, heading, note, more, moreLabel, grid, layout: spec.layout, cardNodes: new Map() };
}

/**
 * Titled rows of cards, such as the parts of a collection or the collections that match a search. Each
 * shelf is `{ key, title, note, items, layout, more, isExpanded, options }`. `layout` is `cards`, which
 * shows one row unless `isExpanded`, or `episodes`, which shows them all. `more` is the button that opens
 * the rest: `{ action, label, data, isAlwaysShown }`. `options` replaces entries of `cardOptions()`.
 */
export function createShelves(context) {
  const { state } = context;
  const shelves = new Map();
  let columns = 0;

  // Home has no Display menu, so its rows do not follow the choice made on another page.
  const shownView = () => (shownMode(state) === 'home' ? 'grid' : state.view);

  function measureColumns() {
    const width = state.refs.shelves.clientWidth;
    const cardWidth = shownView() === 'compact' ? COMPACT_CARD_MIN_WIDTH : CARD_MIN_WIDTH;
    return Math.max(MIN_COLUMNS, Math.floor((width + CARD_GAP) / (cardWidth + CARD_GAP)));
  }

  function previewLength() {
    if (shownView() === 'list') return LIST_PREVIEW;
    // One row of two cards says little about a collection, so narrow screens get two rows.
    return columns === MIN_COLUMNS ? columns * 2 : columns;
  }

  function renderShelf(ref, spec, store) {
    const isPreview = spec.layout !== 'episodes';
    const items = isPreview && !spec.isExpanded ? spec.items.slice(0, previewLength()) : spec.items;
    setText(ref.heading, spec.title);
    setText(ref.note, spec.note);
    ref.note.hidden = !spec.note;
    ref.more.hidden = !spec.more || (isPreview && spec.items.length <= items.length && !spec.more.isAlwaysShown);
    if (spec.more) {
      ref.more.dataset.action = spec.more.action;
      Object.assign(ref.more.dataset, spec.more.data);
      setText(ref.moreLabel, spec.more.label);
    }
    ref.grid.dataset.view = shownView();
    ref.grid.style.setProperty('--columns', columns);
    renderMediaGrid(ref, items, store, {
      ...context.cardOptions(),
      ...spec.options,
      ...(isPreview ? {} : { createCard: createEpisodeRow, updateCard: updateEpisodeRow }),
    });
  }

  function renderShelves(specs, store) {
    const container = state.refs.shelves;
    container.hidden = !specs.length;
    columns = specs.length ? measureColumns() : 0;
    const keys = new Set(specs.map((spec) => spec.key));
    shelves.forEach((ref, key) => {
      if (keys.has(key) && ref.section.isConnected) return;
      ref.section.remove();
      shelves.delete(key);
    });
    let previous = null;
    for (const spec of specs) {
      let ref = shelves.get(spec.key);
      if (!ref || ref.layout !== spec.layout) {
        ref?.section.remove();
        ref = createShelf(spec);
        shelves.set(spec.key, ref);
      }
      const next = previous ? previous.nextElementSibling : container.firstElementChild;
      if (next !== ref.section) container.insertBefore(ref.section, next);
      previous = ref.section;
      renderShelf(ref, spec, store);
    }
  }

  /** Show more or fewer cards when the window changes how many fit in a row. */
  function observeShelfWidth() {
    const observer = new ResizeObserver(() => {
      if (columns && measureColumns() !== columns) context.renderCatalog({ preserveScroll: true });
    });
    observer.observe(state.refs.main);
    return observer;
  }

  return { renderShelves, observeShelfWidth };
}
