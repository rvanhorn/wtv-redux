# Preparing a release

A push to `main` publishes a release when `package.json` holds a version that has no release yet. The [latest release on GitHub](https://github.com/rvanhorn/wtv-redux/releases/latest) is where people download the userscript.

## Review the commits since the last release

Run this in a checkout with the full history and tags, with the last version in place of `v1.0.0`:

```bash
git --no-pager log --reverse --format='%h %s' v1.0.0..HEAD
```

`feat` commits belong under Also New, `perf` under What’s Different for You and `fix` under Fixed. Read the full message of each one. Combine related commits and describe what people can do now. Leave out work on the repository that nobody sees in the app.

Write the entry when you prepare the release, not as each change lands. The [changelog](CHANGELOG.md) lists only finished versions.

## Write the entry in the standard layout

Every entry uses this layout, in this order. Leave out a section with nothing in it.

```markdown
### Pick Up Each Series Where You Left Off

One short paragraph on the main change and where to find it.

### Also New

- One plain sentence for each smaller feature.

### What’s Different for You

- One plain sentence for each renamed, moved or changed thing.

### Fixed

- One plain sentence for each fix.
```

1. Start with the biggest change. Its heading says what people can do now, in title case.
2. If a second feature needs a real explanation, give it a heading of its own above **Also New**.
3. If people must act to upgrade, add a last section such as **Upgrading from 0.5.0**.
4. Put the names of buttons, menus and pages in bold, and write a path as **Settings › Display**.
5. Use text only, with no pictures.

[release-page.mjs](scripts/release-page.mjs) builds the GitHub page from the entry. It makes the first heading the largest, then adds the download link, what people need and the steps under [How to Install](README.md#how-to-install) from the README, and the links at the end. It stops with an error if the entry does not start with a headline.

## Prepare the version and preview the page

1. Run `pnpm version patch --no-git-tag-version`, or give the version in place of `patch`. This also refreshes `src/data/catalog.json`. The command needs a clean checkout. If the refresh fails, fix the cause and run `pnpm run catalog:refresh`.
2. Add the entry at the top of the changelog under a dated heading such as `## [1.1.0] - 2027-01-15`. Add its comparison link at the bottom, from the previous tag to the new one.
3. Run `pnpm run release:notes` to see the whole GitHub page. Add a version, as in `pnpm run release:notes 1.0.0`, to see an earlier one.
4. Run `pnpm run verify`, then `pnpm run build`. Install `dist/WarhammerTV-Redux.user.js` in your browser and try it signed in.
5. Review the changes and commit them.

## Publish by pushing to main

**Pushing the commit publishes the release automatically.** The [workflow](.github/workflows/release.yml) builds the page and runs `pnpm run verify`. If both succeed, a second job creates the tag, `v` followed by the version, and publishes the tested file under the title **WTV Redux** and the version.

- If a check fails, nothing is published and no tag exists. Push the fix with the same version.
- A push that leaves a published version unchanged runs the checks and publishes nothing.
- A version may not go down, and a force push stops the workflow.

Pull requests run the same checks and never publish.

## Verify the release

1. Read the page on GitHub and follow its download link.
2. Install the file over the previous version. Confirm the version in **Settings › Help and About › About**, and that your Watchlist and Watched list are still there.

## Correct a published page

Edit the entry in the changelog, then write the page to a file and send it to GitHub:

```bash
pnpm --silent run release:notes 1.0.0 > release-notes.md
```

```bash
gh release edit v1.0.0 --title "WTV Redux 1.0.0" --notes-file release-notes.md
```

Git ignores `release-notes.md`. Commit and push the corrected changelog, so that both say the same.
