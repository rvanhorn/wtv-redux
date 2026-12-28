import { episodeOf } from '../features/collection-parts.js';
import { isWatched } from '../storage/storage.js';
import { makeElement } from '../utils/dom.js';
import { actionButton, setText } from './icons.js';
import { createCardArtwork, patchWatchedButton, updateCardArtwork } from './media-card.js';

/** One numbered episode of a story, with its own Mark Watched button. */
export function createEpisodeRow(item) {
  const article = makeElement('article', 'whtv-episode');
  article.dataset.id = item.id;
  const number = makeElement('span', 'whtv-episode-number');
  const artwork = createCardArtwork();
  const body = makeElement('div', 'whtv-episode-body');
  const heading = makeElement('h3');
  const title = actionButton('details', '', '', 'whtv-card-title', item.id);
  heading.append(title);
  const description = makeElement('p', 'whtv-episode-description');
  body.append(heading, description);
  const runtime = makeElement('span', 'whtv-episode-runtime');
  const watched = actionButton('watched', 'Mark Watched', 'check', 'whtv-button whtv-watched-toggle', item.id);
  article.append(number, artwork.art, body, runtime, watched);
  return { article, artwork, number, title, description, runtime, watched, signature: '' };
}

export function updateEpisodeRow(ref, item, store, options) {
  const isDone = isWatched(store, item);
  const signature = JSON.stringify([options.sourceSignature([item]), isDone]);
  if (signature === ref.signature) return;
  ref.signature = signature;
  const { number, name } = episodeOf(item);
  ref.article.dataset.watched = String(isDone);
  setText(ref.number, number);
  updateCardArtwork(ref.artwork, item);
  setText(ref.title, name || item.title);
  ref.title.setAttribute('aria-label', `Details for ${item.title}`);
  setText(ref.description, item.description);
  setText(ref.runtime, options.runtimeText(item));
  patchWatchedButton(ref.watched, item, store, true);
}
