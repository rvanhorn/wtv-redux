// Prints the GitHub page of the version in package.json, or of the version given.
import fs from 'node:fs/promises';

import { releasePage } from './release-page.mjs';

const [changelog, readme, manifest] = await Promise.all(
  ['CHANGELOG.md', 'README.md', 'package.json'].map((file) => fs.readFile(file, 'utf8')),
);
process.stdout.write(releasePage({ version: process.argv[2] || JSON.parse(manifest).version, changelog, readme }));
