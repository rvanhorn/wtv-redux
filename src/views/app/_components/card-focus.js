export const CARD_SELECTOR = '.whtv-card, .whtv-episode';

const MEDIA_SELECTOR = '.whtv-card-media';

export function visibleCards(main) {
  return [...main.querySelectorAll(CARD_SELECTOR)].filter((card) => !card.closest('[hidden]'));
}

/** The control of another card that does what `control` does in its own card. */
function sameControl(control, card) {
  if (control.matches('.whtv-card-title')) return card.querySelector('.whtv-card-title');
  const { action } = control.dataset;
  return (action && card.querySelector(`[data-action="${action}"]`)) || card.querySelector(MEDIA_SELECTOR);
}

/** The nearest card in the next row above or below `current`, also when that row belongs to another shelf. */
function cardInNextRow(cards, current, isDown) {
  const from = current.getBoundingClientRect();
  const center = from.left + from.width / 2;
  const boxes = cards
    .map((card) => ({ card, box: card.getBoundingClientRect() }))
    .filter(({ box }) => (isDown ? box.top >= from.bottom - 1 : box.bottom <= from.top + 1));
  if (!boxes.length) return null;
  const tops = boxes.map(({ box }) => box.top);
  const rowTop = isDown ? Math.min(...tops) : Math.max(...tops);
  const distance = ({ box }) => Math.abs(box.left + box.width / 2 - center);
  return boxes
    .filter(({ box }) => Math.abs(box.top - rowTop) < 1)
    .reduce((nearest, entry) => (distance(entry) < distance(nearest) ? entry : nearest)).card;
}

/** Move the focus from one card to the next one in the direction of the arrow `key`. Returns whether it moved. */
export function moveBetweenCards(main, key) {
  const control = document.activeElement;
  const current = control?.closest(CARD_SELECTOR);
  if (!current || !main.contains(current)) return false;
  const cards = visibleCards(main);
  const index = cards.indexOf(current);
  const target = {
    ArrowLeft: () => cards[index - 1],
    ArrowRight: () => cards[index + 1],
    ArrowUp: () => cardInNextRow(cards, current, false),
    ArrowDown: () => cardInNextRow(cards, current, true),
  }[key]?.();
  if (!target) return false;
  sameControl(control, target).focus({ preventScroll: true });
  target.scrollIntoView({ block: 'nearest' });
  return true;
}

/** The first of `cards` that starts on screen, or the last one when the page is scrolled past them all. */
export function firstCardOnScreen(cards, scroller) {
  const screenTop = scroller.getBoundingClientRect().top;
  return cards.find((card) => card.getBoundingClientRect().top >= screenTop - 1) || cards.at(-1);
}

/**
 * Focus the first card that starts on screen, so that a viewer who scrolled down or came back keeps the
 * place. At the top of a page that is its first card. Returns false on a page without cards.
 */
export function focusFirstCardOnScreen(main, scroller) {
  const card = firstCardOnScreen(visibleCards(main), scroller);
  card?.querySelector(MEDIA_SELECTOR).focus({ preventScroll: true });
  card?.scrollIntoView({ block: 'nearest' });
  return Boolean(card);
}
