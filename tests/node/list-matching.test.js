// Realistic failure: a stored watchlist or watched record no longer matches its video, because the
// site changed the link or because the lookup did not see an entry the caller just changed. The list
// then shows the wrong marks, and a toggle or an import duplicates or deletes the wrong entry.
// ARCHITECTURE.md's contract: a record matches by id, else by URL (ignoring the hash, `screen-id`,
// and a trailing slash) or by stable identity, and callers change a bucket in place between lookups.
import assert from 'node:assert/strict';
import test from 'node:test';
import { isSaved, isWatched, matchingStoreKey } from '../../src/storage/storage.js';

globalThis.location ??= new URL('https://warhammertv.com');
globalThis.window ??= globalThis;

function video(id, { stream = id, chain = '' } = {}) {
  const selfLink = `https://zapp-gw.web.app/beacon/video-preload/${id}/streams/${stream}${chain}`;
  return {
    id: `video:${id}:${stream}`,
    title: `Video ${id}`,
    href: `https://warhammertv.com/player?self-link=${encodeURIComponent(selfLink)}`,
  };
}

const entryFor = ({ title, href }) => ({ title, href });

test('prefers the entry stored under the item id over another entry with the same URL', () => {
  const item = video(201);
  const bucket = { 'old-key': entryFor(item), [item.id]: entryFor(item) };

  assert.equal(matchingStoreKey(bucket, item), item.id);
});

test('matches an old key by URL, ignoring the hash, screen-id, and a trailing slash', () => {
  // Without a self-link the stable identity depends on the title, so only the URL can match here.
  const bucket = {
    'old-key': { title: 'Old Title', href: 'https://warhammertv.com/player/?video=55&screen-id=home#top' },
  };
  const item = { id: 'player:/player:new title', title: 'New Title', href: 'https://warhammertv.com/player?video=55' };

  assert.equal(matchingStoreKey(bucket, item), 'old-key');
});

test('matches an old key by stable identity when the autoplay chain in the link changed', () => {
  const bucket = { 'old-key': entryFor(video(201, { chain: '?play_next_ids=202,203' })) };

  assert.equal(matchingStoreKey(bucket, video(201, { chain: '?play_next_ids=204' })), 'old-key');
  assert.equal(matchingStoreKey(bucket, video(201, { stream: 999 })), '');
  assert.equal(matchingStoreKey(bucket, video(202)), '');
});

test('sees an entry added, replaced, or deleted in the same bucket since the last lookup', () => {
  const first = video(201);
  const second = video(202);
  const store = { saved: {}, watched: {} };
  for (const [name, isMarked] of [
    ['saved', isSaved],
    ['watched', isWatched],
  ]) {
    const bucket = store[name];
    const marks = () => [isMarked(store, first), isMarked(store, second)];
    assert.deepEqual(marks(), [false, false], `${name}: empty`);

    bucket['old-key'] = entryFor(first);
    assert.deepEqual(marks(), [true, false], `${name}: added`);

    bucket['old-key'] = entryFor(second);
    assert.deepEqual(marks(), [false, true], `${name}: replaced under the same key`);

    // An import moves a record to its current id this way, which leaves the entry count unchanged.
    delete bucket['old-key'];
    bucket[second.id] = entryFor(second);
    assert.equal(matchingStoreKey(bucket, second), second.id, `${name}: moved to its id`);

    delete bucket[second.id];
    assert.deepEqual(marks(), [false, false], `${name}: deleted`);
  }
});
