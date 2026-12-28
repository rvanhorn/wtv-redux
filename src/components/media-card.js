import { makeElement } from '../utils/dom.js';
import { iconButton, actionButton, icon, createImage, fallbackArtwork, setImage, setText } from './icons.js';
import { isSaved, isWatched } from '../storage/storage.js';

/** Internal names for titles without a known section. They tell a viewer nothing, so no view shows them. */
export const PLACEHOLDER_CATEGORIES = ['Catalog', 'Library'];

/** The artwork that plays a title, with the progress the site reports along its bottom edge. */
export function createCardArtwork() {
  const art = makeElement('div', 'whtv-card-art');
  const media = makeElement('a', 'whtv-card-media');
  media.dataset.whtvCardLink = 'true';
  const image = createImage('whtv-card-img');
  const overlay = makeElement('span', 'whtv-card-play');
  overlay.append(icon('play'));
  media.append(fallbackArtwork(), image, overlay);
  const progress = makeElement('div', 'whtv-progress');
  const fill = makeElement('span');
  progress.append(fill);
  art.append(media, progress);
  return { art, media, image, progress, fill };
}

export function updateCardArtwork(ref, item) {
  ref.media.href = item.href;
  ref.media.setAttribute('aria-label', `${item.type === 'Series' ? 'View Episodes in' : 'Play'}: ${item.title}`);
  setImage(ref.image, item.image);
  ref.progress.hidden = !(item.progress > 0 && item.progress < 100);
  ref.fill.style.width = `${Number(item.progress) || 0}%`;
  ref.progress.title = `${item.progress}% played on the source page`;
}

export function createMediaCard(item) {
  const article = makeElement('article', 'whtv-card');
  article.dataset.id = item.id;
  const artwork = createCardArtwork();
  const save = iconButton('save', `Save ${item.title}`, 'bookmark', '', item.id);
  const watched = iconButton('watched', `Mark Watched: ${item.title}`, 'check', '', item.id);
  const details = iconButton('details', `Details for ${item.title}`, 'info', 'whtv-card-detail', item.id);
  const more = icon('more');
  more.classList.add('whtv-card-more');
  details.append(more);
  const actions = makeElement('div', 'whtv-card-actions');
  actions.append(save, watched, details);
  artwork.art.append(actions);
  article.append(artwork.art);
  const body = makeElement('div', 'whtv-card-body');
  const heading = makeElement('h3');
  const title = actionButton('details', '', '', 'whtv-card-title', item.id);
  heading.append(title);
  const meta = makeElement('div', 'whtv-metadata');
  const description = makeElement('p', 'whtv-card-description');
  body.append(heading, meta, description);
  article.append(body);
  return { article, artwork, save, watched, title, meta, description, signature: '' };
}

/** What the viewer did with a title. A list does not repeat its own name on every card. */
export function viewerFlags(item, store, { isWatchedList, isWatchlist }) {
  const flags = [];
  if (isWatched(store, item) && !isWatchedList)
    flags.push({ label: 'Watched', iconName: 'check', className: 'whtv-watchedflag' });
  if (isSaved(store, item) && !isWatchlist)
    flags.push({ label: 'Saved', iconName: 'bookmark', className: 'whtv-savedflag' });
  return flags;
}

/** The line under a card's title. Each flag, such as Watched, leads the facts with an icon of its own. */
export function renderFacts(container, flags, facts, renderMetadata) {
  renderMetadata(container, [...flags.map((flag) => flag.label), ...facts]);
  flags.forEach(({ iconName, className }, index) => {
    const node = container.children[index];
    if (node.classList.contains(className)) return;
    node.classList.add(className);
    node.prepend(icon(iconName));
  });
}

const MAX_STEP_MARKS = 20;

/** How far the viewer is in a collection: one mark per video, or a plain bar when there are too many. */
function renderSteps(ref, steps) {
  if (!ref.steps && !steps) return;
  if (!ref.steps) {
    ref.steps = makeElement('div', 'whtv-steps');
    ref.steps.setAttribute('role', 'img');
    ref.meta.after(ref.steps);
  }
  ref.steps.hidden = !steps;
  if (!steps) return;
  const { done, total } = steps;
  const parts = total <= MAX_STEP_MARKS ? Array.from({ length: total }, () => 1) : [done, total - done].filter(Boolean);
  const marks = parts.map((size, index) => {
    const mark = makeElement('i');
    mark.style.flexGrow = size;
    mark.dataset.done = String(total <= MAX_STEP_MARKS ? index < done : index === 0 && done > 0);
    return mark;
  });
  ref.steps.setAttribute('aria-label', `${done} of ${total} watched`);
  ref.steps.replaceChildren(...marks, makeElement('span', '', `${done} of ${total}`));
}

export function patchSaveButton(button, item, store, withText = false) {
  const saved = isSaved(store, item);
  button.setAttribute('aria-pressed', String(saved));
  const label = saved ? `Remove ${item.title} from Watchlist` : `Save ${item.title} to Watchlist`;
  button.setAttribute('aria-label', label);
  button.title = label;
  if (withText) setText(button.querySelector('span'), saved ? 'In Watchlist' : 'Add to Watchlist');
}

export function patchWatchedButton(button, item, store, withText = false) {
  const watched = isWatched(store, item);
  const label = watched ? 'Marked Watched' : 'Mark Watched';
  button.setAttribute('aria-pressed', String(watched));
  button.setAttribute('aria-label', `${label}: ${item.title}`);
  button.title = watched ? 'Remove from Watched' : 'Mark Watched';
  if (withText) setText(button.querySelector('span'), watched ? 'Watched' : 'Mark Watched');
}

/** `options.describe` lets a shelf replace a card's `{ title, facts, steps }` with its own. */
export function updateMediaCard(ref, item, store, options) {
  const { sourceSignature, seriesCountLabel, runtimeText } = options;
  const record = item.type === 'Series' ? options.seriesData.get(options.seriesId(item)) : null;
  const own = options.describe?.(item);
  const signature = JSON.stringify([
    sourceSignature([item]),
    own,
    seriesCountLabel(item),
    record?.year,
    record?.description,
    isSaved(store, item),
    isWatched(store, item),
    options.openSeriesId,
    options.isWatchlist,
    options.isWatchedList,
  ]);
  if (signature === ref.signature) return;
  ref.signature = signature;
  ref.article.dataset.contentType = item.type;
  updateCardArtwork(ref.artwork, item);
  setText(ref.title, own?.title || item.title);
  ref.title.title = own?.title || item.title;
  // On the page of its own collection a video shows its year, because every card there has the same series.
  const isInOpenSeries = Boolean(options.openSeriesId) && item.parentSeriesId === options.openSeriesId;
  const facts =
    item.type === 'Series'
      ? [seriesCountLabel(item), options.hasNoSeriesYear ? '' : record?.year || item.year]
      : [runtimeText(item), isInOpenSeries ? item.year : item.series === item.title ? '' : item.series];
  renderFacts(ref.meta, viewerFlags(item, store, options), own?.facts || facts, options.renderMetadata);
  renderSteps(ref, own?.steps);
  setText(ref.description, record?.description || item.description);
  ref.description.hidden = !(record?.description || item.description);
  patchSaveButton(ref.save, item, store);
  patchWatchedButton(ref.watched, item, store);
}
