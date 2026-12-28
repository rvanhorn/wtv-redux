import { firstCardOnScreen, visibleCards } from './card-focus.js';

const topOf = (element) => element.getBoundingClientRect().top;

/**
 * Where the viewer is on a page: the scroll position, and the first card on screen with its distance
 * from the top. The browser keeps the last drawn height of a card outside the view, and another page
 * can draw that card taller or shorter, so the scroll position alone can lead to another place.
 */
export function readScrollPlace({ main, scroller }) {
  if (!scroller) return { scroll: 0, card: null };
  const cards = scroller.scrollTop > 0 ? visibleCards(main) : [];
  const card = firstCardOnScreen(cards, scroller);
  return {
    scroll: scroller.scrollTop,
    card: card ? { index: cards.indexOf(card), id: card.dataset.id, offset: topOf(card) - topOf(scroller) } : null,
  };
}

/** Return to a place from `readScrollPlace`, by its card while that card is still at the same position in the list. */
export function restoreScrollPlace({ main, scroller }, place) {
  if (!scroller) return;
  scroller.scrollTop = place.scroll;
  if (!place.card) return;
  const card = visibleCards(main)[place.card.index];
  if (card?.dataset.id === place.card.id) scroller.scrollTop += topOf(card) - topOf(scroller) - place.card.offset;
}
