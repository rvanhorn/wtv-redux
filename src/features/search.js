/** Whether the page shows search results. Inside a collection a query narrows that collection instead. */
export function isSearching(state) {
  return Boolean(state.query.trim()) && !state.activeSeriesId;
}

/** The mode a page is shown in. A search from Home looks everywhere, as one from All Videos does. */
export function shownMode(state) {
  return state.mode === 'home' && isSearching(state) ? 'catalog' : state.mode;
}

const lowerCase = (text) => text.toLocaleLowerCase().replace(/[‘’]/g, "'");

/** One spelling for words that viewers and the site write in different ways: armor and armour, Tau and T'au. */
function foldSpelling(text) {
  return text
    .normalize('NFD')
    .replace(/\p{M}|'/gu, '')
    .replace(/(arm|behavi|col|fav|flav|harb|hon|hum|lab|neighb|rum|splend|val|vig)our/g, '$1or')
    .replace(/grey/g, 'gray')
    .replace(/centre/g, 'center')
    .replace(/(def|off)ence/g, '$1ense')
    .replace(/[-–—]/g, ' ');
}

/** Prepare a query for `matchesSearch`. An empty list matches everything. */
export function searchTerms(query) {
  return lowerCase(query)
    .split(/\s+/)
    .filter(Boolean)
    .map((text) => ({
      text,
      wholeNumber: /^\d+$/.test(text) ? new RegExp(`\\b${text}\\b`) : null,
      folded: foldSpelling(text).split(/\s+/).filter(Boolean),
    }));
}

/** Whether `text` holds every term. A term counts as typed too, so results stay while a word is unfinished. */
export function matchesSearch(terms, text) {
  if (!terms.length) return true;
  const plain = lowerCase(text);
  const folded = foldSpelling(plain);
  return terms.every((term) =>
    term.wholeNumber
      ? term.wholeNumber.test(plain)
      : plain.includes(term.text) || term.folded.every((part) => folded.includes(part)),
  );
}
