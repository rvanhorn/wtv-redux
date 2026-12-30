const INTRODUCTION = 'WTV Redux adds a searchable catalog and your own lists to Warhammer TV.';
const PLAIN_HEADINGS = ['Also New', 'What’s Different for You', 'Fixed', 'Added', 'Changed'];
export const USERSCRIPT_NAME = 'WarhammerTV-Redux.user.js';

/** The text below a heading, up to the next heading that `end` matches. */
function sectionBelow(text, heading, end) {
  const below = text.slice(heading.index + heading[0].length);
  const next = below.search(end);
  return (next === -1 ? below : below.slice(0, next)).trim();
}

/**
 * Builds the GitHub page of a release from its changelog entry and the install steps of the README.
 *
 * @param {{ version: string, changelog: string, readme: string }} source
 * @returns {string} The page in Markdown.
 */
export function releasePage({ version, changelog, readme }) {
  const headings = [...changelog.matchAll(/^## \[([^\]\r\n]+)\] - \d{4}-\d{2}-\d{2}$/gm)];
  const matches = headings.filter((heading) => heading[1] === version);
  if (matches.length !== 1) throw new Error(`Expected exactly one dated CHANGELOG.md entry for [${version}].`);
  const entry = sectionBelow(changelog, matches[0], /^(?:## |\[[^\]]+\]: )/m);
  const headline = entry.match(/^### (.+)/)?.[1];
  if (!headline || PLAIN_HEADINGS.includes(headline))
    throw new Error(`Start the ${version} changelog entry with a ### headline that names its main change.`);

  const link = changelog
    .split('\n')
    .find((line) => line.startsWith(`[${version}]: `))
    ?.slice(`[${version}]: `.length);
  if (!link) throw new Error(`Missing the link for [${version}] at the end of CHANGELOG.md.`);
  const repository = link.replace(/\/(?:compare|releases)\/.*/, '');

  const needs = readme.match(/^You’ll need .+/m)?.[0];
  if (!needs) throw new Error('Missing the line in README.md that starts with You’ll need.');
  const install = readme.match(/^## How to Install$/m);
  const steps = install && sectionBelow(readme, install, /^#/m);
  if (!steps || !/^1\. /m.test(steps)) throw new Error('Missing the steps under How to Install in README.md.');

  const guide = `[User guide](${repository}/blob/v${version}/README.md)`;
  return [
    INTRODUCTION,
    entry.replace(/^###/gm, '##').replace(/^##/, '#'),
    `## [Download WTV Redux ${version}](${repository}/releases/download/v${version}/${USERSCRIPT_NAME})`,
    needs,
    `## How to Install\n\n${steps}`,
    link.includes('/compare/') ? `[View all changes](${link}) · ${guide}` : guide,
  ]
    .join('\n\n')
    .concat('\n');
}
