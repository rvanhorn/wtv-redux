import { createMediaCard, updateMediaCard } from './media-card.js';

/** Show `items` as cards in `target.grid`, reusing the cards that `target.cardNodes` holds by item id. */
export function renderMediaGrid(target, items, store, options) {
  const { grid, cardNodes } = target;
  const { createCard = createMediaCard, updateCard = updateMediaCard } = options;
  const visibleIds = new Set(items.map((item) => item.id));
  cardNodes.forEach((ref, id) => {
    ref.article.hidden = !visibleIds.has(id);
  });
  let previous = null;
  items.forEach((item) => {
    let ref = cardNodes.get(item.id);
    if (!ref) {
      ref = createCard(item);
      cardNodes.set(item.id, ref);
    }
    updateCard(ref, item, store, options);
    ref.article.hidden = false;
    const next = previous ? previous.nextElementSibling : grid.firstElementChild;
    if (next !== ref.article) grid.insertBefore(ref.article, next);
    previous = ref.article;
  });
  // Cards outside the current view stay in the grid as hidden nodes so that their decoded artwork
  // survives a visit to a series and back. Only cards for items that left every view are removed.
  const knownIds = options.knownItems ? new Set(options.knownItems(store).map((item) => item.id)) : visibleIds;
  cardNodes.forEach((ref, id) => {
    if (!knownIds.has(id)) {
      ref.article.remove();
      cardNodes.delete(id);
    }
  });
}
