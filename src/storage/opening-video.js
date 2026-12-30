import { fieldText, imageHref } from '../utils/url.js';

const OPENING_KEY = 'whtv-redux-opening-video';
// A signed-out viewer can come to the player much later, by way of the sign-in page.
const OPENING_MAX_AGE_MS = 30000;

/** Hand the video that a click opens over to the player page, which loads as a new page in the same tab. */
export function keepOpeningVideo({ id, title, detail, image, from, startedAt }) {
  try {
    sessionStorage.setItem(OPENING_KEY, JSON.stringify({ id, title, detail, image, from, startedAt }));
  } catch {}
}

export function forgetOpeningVideo() {
  try {
    sessionStorage.removeItem(OPENING_KEY);
  } catch {}
}

/** The video with this id, if a click just opened it. It is handed over once, so a reload shows no loading screen. */
export function takeOpeningVideo(id) {
  try {
    const video = JSON.parse(sessionStorage.getItem(OPENING_KEY));
    forgetOpeningVideo();
    const age = Date.now() - video?.startedAt;
    if (video?.id !== id || !(age >= 0 && age < OPENING_MAX_AGE_MS)) return null;
    const { left, top, width, height } = video.from || {};
    return {
      id,
      title: fieldText(video.title, 500),
      detail: fieldText(video.detail, 500),
      image: imageHref(video.image),
      from: [left, top, width, height].every(Number.isFinite) ? { left, top, width, height } : null,
      startedAt: video.startedAt,
    };
  } catch {
    return null;
  }
}
