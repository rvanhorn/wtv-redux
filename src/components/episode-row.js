import { episodeTitle } from '../features/collection-parts.js';
import { isSaved, isWatched } from '../storage/storage.js';
import { makeElement } from '../utils/dom.js';
import { actionButton, iconButton, setText } from './icons.js';
import {
  createCardArtwork,
  patchSaveButton,
  patchWatchedButton,
  renderFacts,
  updateCardArtwork,
  viewerFlags,
} from './media-card.js';

/** One video of a story: a numbered episode, or an extra such as a Final Cut. */
export function createEpisodeRow(item) {
  const article = makeElement('article', 'whtv-episode');
  article.dataset.id = item.id;
  const artwork = createCardArtwork();
  const body = makeElement('div', 'whtv-episode-body');
  const heading = makeElement('h3');
  const title = actionButton('details', '', '', 'whtv-card-title', item.id);
  heading.append(title);
  const meta = makeElement('div', 'whtv-metadata');
  const description = makeElement('p', 'whtv-episode-description');
  body.append(heading, meta, description);
  const save = iconButton('save', `Save ${item.title}`, 'bookmark', '', item.id);
  const watched = iconButton('watched', `Mark Watched: ${item.title}`, 'check', '', item.id);
  const details = iconButton('details', `Details for ${item.title}`, 'info', '', item.id);
  const actions = makeElement('div', 'whtv-episode-actions');
  actions.append(save, watched, details);
  article.append(artwork.art, body, actions);
  return { article, artwork, title, meta, description, save, watched, signature: '' };
}

export function updateEpisodeRow(ref, item, store, options) {
  const isDone = isWatched(store, item);
  const signature = JSON.stringify([options.sourceSignature([item]), isDone, isSaved(store, item)]);
  if (signature === ref.signature) return;
  ref.signature = signature;
  ref.article.dataset.watched = String(isDone);
  updateCardArtwork(ref.artwork, item);
  setText(ref.title, episodeTitle(item));
  const facts = [item.year, options.runtimeText(item), item.ageRating];
  renderFacts(ref.meta, viewerFlags(item, store, options), facts, options.renderMetadata);
  setText(ref.description, item.description);
  patchSaveButton(ref.save, item, store);
  patchWatchedButton(ref.watched, item, store);
}
