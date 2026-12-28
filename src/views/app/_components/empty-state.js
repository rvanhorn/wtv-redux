import { actionButton, loader } from '../../../components/icons.js';
import { makeElement } from '../../../utils/dom.js';

const TITLES = {
  loading: 'Loading Titles',
  'series-source': 'Series Details Unavailable',
  library: 'Your Watchlist Is Empty',
  watched: 'No Watched Entries Yet',
  filter: 'No Titles Match These Filters',
  search: 'Nothing Found',
};

const MESSAGES = {
  loading: 'Warhammer TV is still providing catalog data.',
  'series-source': 'The catalog remains available. Retry the series or open the original page.',
  library: 'Save a title from its card or its details, and it waits here.',
  watched: 'Titles you mark as watched appear here.',
  filter: 'Clear a filter or search for another title.',
  search: 'Check the spelling, or try fewer words.',
};

/** Fill the empty-state panel for `reason`, or hide it when `reason` is empty. `series` is the open collection. */
export function renderEmpty(state, reason, series = null) {
  const empty = state.refs.empty;
  // Loading renders the page every few hundred milliseconds. New buttons each time would drop the
  // viewer's focus and swallow a press that a render interrupts.
  const signature = `${reason}|${state.mode}|${series?.id || ''}`;
  if (empty.dataset.signature === signature) return;
  empty.dataset.signature = signature;
  empty.hidden = !reason;
  empty.replaceChildren();
  if (!reason) return;
  const isEmptyList = ['library', 'watched'].includes(reason);
  const title = TITLES[reason] || 'No Catalog Titles Were Found';
  const message = MESSAGES[reason] || 'Use Retry or return to the original site.';
  // The spinner's label is the heading while loading; other states are not in progress.
  empty.append(reason === 'loading' ? loader(title) : makeElement('h3', '', title), makeElement('p', '', message));
  // Titles to add stand right below an empty list, so it needs no button.
  if (isEmptyList) return;
  const actions = makeElement('div', 'whtv-actions');
  if (reason === 'series-source')
    actions.append(actionButton('retry-series', 'Retry', 'refresh', 'whtv-button', series.id));
  if (reason === 'loading' || reason === 'source') actions.append(actionButton('refresh', 'Retry', 'refresh'));
  if (reason === 'filter') actions.append(actionButton('reset', 'Clear Filters', 'refresh'));
  if (reason === 'search') {
    if (series || ['library', 'watched'].includes(state.mode)) {
      const everywhere = actionButton('scope', 'Search Everywhere', 'search');
      everywhere.dataset.scope = 'catalog';
      actions.append(everywhere);
    }
    actions.append(actionButton('reset', 'Clear Search', 'close'));
  }
  actions.append(actionButton('original', 'Original Site', 'external'));
  empty.append(actions);
}
