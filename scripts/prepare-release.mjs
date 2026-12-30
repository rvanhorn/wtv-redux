import fs from 'node:fs/promises';
import { execFileSync } from 'node:child_process';

import { releasePage } from './release-page.mjs';

function parseVersion(version) {
  if (typeof version !== 'string' || !/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(version)) {
    throw new Error(`Expected a stable major.minor.patch version, received ${version}`);
  }
  return version.split('.').map(BigInt);
}

const { before, forced } = JSON.parse(await fs.readFile(process.env.GITHUB_EVENT_PATH, 'utf8'));
if (forced) throw new Error('Release detection does not support force pushes.');

if (!before || /^0+$/.test(before)) {
  console.log('Initial branch push establishes the version baseline; no release.');
} else {
  if (!/^[a-f0-9]{40}$/.test(before)) throw new Error('Invalid previous commit.');
  const { version } = JSON.parse(await fs.readFile('package.json', 'utf8'));
  const previous = JSON.parse(execFileSync('git', ['show', `${before}:package.json`], { encoding: 'utf8' }));
  const currentParts = parseVersion(version);
  const previousParts = parseVersion(previous.version);
  const changedPart = currentParts.findIndex((part, index) => part !== previousParts[index]);
  // A version whose checks failed has no tag yet, so the push that fixes them releases it.
  const isReleased = execFileSync('git', ['tag', '--list', `v${version}`], { encoding: 'utf8' }).trim() !== '';
  if (changedPart === -1 && isReleased) {
    console.log(`Version remains ${version}; no build or release.`);
  } else {
    if (changedPart !== -1 && currentParts[changedPart] < previousParts[changedPart])
      throw new Error('The package version decreased.');
    const [changelog, readme] = await Promise.all(
      ['CHANGELOG.md', 'README.md'].map((file) => fs.readFile(file, 'utf8')),
    );
    await fs.writeFile('release-notes.md', releasePage({ version, changelog, readme }));
    await fs.appendFile(process.env.GITHUB_OUTPUT, `release=true\nversion=${version}\n`);
    console.log(`Prepared release ${version}.`);
  }
}
