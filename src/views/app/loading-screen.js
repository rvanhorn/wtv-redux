import { createLoadingScreen } from '../../components/loading-screen.js';
import { applyAccent } from '../../features/accent.js';
import { readStore } from '../../state/store.js';
import { forgetOpeningVideo, keepOpeningVideo, takeOpeningVideo } from '../../storage/opening-video.js';
import { makeElement } from '../../utils/dom.js';
import { stableItemId } from '../../utils/url.js';

// The screen must never keep the viewer from what is behind it, so each wait has an end.
const SERVER_WAIT_MS = 30000;
const PLAYER_WAIT_MS = 12000;
const PICTURE_WAIT_MS = 4000;
// How long each screen takes to leave in `loading-screen.css`.
const LEAVE_MS = { doors: 900, classic: 350 };
// A browser drops the requests of a page at the moment a click starts to leave it. A request that the page makes
// after that goes on until the next page is there.
const FETCH_AFTER_MS = 30;
// Back on the screen stops the way to the player, and the browser drops the site's requests with it. The site can
// answer that by taking its page out of the document, some moments later.
const STAY_SETTLE_MS = 3000;

// The picture server allows a browser one day. An address for a fresh copy serves half of one, so that a copy is
// never near its end when a page takes it.
const FRESH_COPY_MS = 12 * 60 * 60 * 1000;

/**
 * The picture server sends most pictures as already older than the day it allows a browser, so Firefox holds each
 * copy for expired from the start and asks the server about it on every new page. On the player page it holds that
 * question back until the page has been read, because it counts the picture server as a tracker, and the screen
 * stood without its artwork meanwhile. The server keeps a picture apart under each query, and sends it as new under
 * one it has not seen. So the catalog fetches the artwork under a query of the half day of the click, which both
 * pages can tell, and the player page finds that copy ready.
 */
function freshCopyOf({ image, startedAt }) {
  if (!image) return '';
  const url = new URL(image, location.origin);
  url.searchParams.set('whtv', String(Math.floor(startedAt / FRESH_COPY_MS)));
  return url.href;
}

/** Whether the browser can draw this picture without asking for it. */
function isAtHand(url) {
  const image = new Image();
  image.src = url;
  const isThere = image.complete && image.naturalWidth > 0;
  if (!isThere) image.removeAttribute('src');
  return isThere;
}

/**
 * The screen between the click on a video and its player. The player is a page of its own, so the screen is
 * drawn twice: over the catalog at the click, and again as soon as the new page has a body, further on in the
 * same movement.
 */
export function createLoadingScreenView({ styleText }) {
  let shown = null;
  let stayedAt = 0;

  function hideLoadingScreen() {
    if (!shown) return;
    const { screen, host, listeners, observer, timers, picture } = shown;
    shown = null;
    listeners.abort();
    observer?.disconnect();
    timers.forEach(clearTimeout);
    if (picture) picture.style.visibility = '';
    if (screen.open) screen.close();
    screen.remove();
    host?.remove();
  }

  /** Let the screen make way for what is behind it. */
  function leaveLoadingScreen() {
    if (!shown || 'leaving' in shown.screen.dataset) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      hideLoadingScreen();
      return;
    }
    shown.screen.dataset.leaving = '';
    shown.timers.push(setTimeout(hideLoadingScreen, LEAVE_MS[shown.name]));
  }

  function createShown(video, onBack) {
    const { accent, loadingScreen: name } = readStore().prefs;
    const { screen, back } = createLoadingScreen(name, video);
    applyAccent(screen, accent);
    const listeners = new AbortController();
    const { signal } = listeners;
    back.addEventListener('click', onBack, { signal });
    screen.addEventListener(
      'cancel',
      (event) => {
        event.preventDefault();
        onBack();
      },
      { signal },
    );
    shown = {
      name,
      screen,
      host: null,
      listeners,
      observer: null,
      timers: [],
      picture: null,
      freshCopy: null,
      isPutBack: false,
      startedAt: video.startedAt,
      presentedAt: 0,
    };
    return shown;
  }

  /** The animations of the screen go on from where they would be since the click. */
  function countFromClick() {
    shown.screen.style.setProperty('--elapsed', `${shown.presentedAt - shown.startedAt}ms`);
  }

  /**
   * Put the screen in a shadow root of `host`, where the site's styles do not reach it. One of them keeps every
   * picture as narrow as its parent.
   */
  function presentIn(host) {
    const { screen } = shown;
    const root = host.shadowRoot || host.attachShadow({ mode: 'open' });
    root.replaceChildren(makeElement('slot'), makeElement('style', '', styleText), screen);
    shown.presentedAt = Date.now();
    countFromClick();
    // A page that is thrown away with the screen in it leaves the screen marked as open.
    screen.removeAttribute('open');
    screen.showModal();
    // The browser would focus Back and draw a ring around it that the viewer did not ask for.
    screen.focus({ preventScroll: true });
  }

  /** Cover the catalog while the browser waits for the player page. `item` can be unknown. */
  function showLoadingScreen(href, item, picture) {
    hideLoadingScreen();
    const isDrawn = picture?.naturalWidth > 4 && !picture.hidden;
    const { left, top, width, height } = isDrawn ? picture.getBoundingClientRect() : {};
    const video = {
      id: stableItemId(href),
      title: item?.title || '',
      detail: item && item.series !== item.title ? item.series : '',
      image: isDrawn ? picture.src : item?.image || '',
      from: isDrawn ? { left, top, width, height } : null,
      startedAt: Date.now(),
    };
    keepOpeningVideo(video);
    const stay = () => {
      const { isPutBack } = shown;
      stayedAt = Date.now();
      window.stop();
      forgetOpeningVideo();
      hideLoadingScreen();
      // A page that was put back has lost the site's own scripts.
      if (isPutBack) location.reload();
    };
    const { listeners, timers } = createShown(video, stay);
    // The site's framework reloads the page when a request of its own fails, and Firefox drops those requests as a
    // click starts to leave the page. That reload took the place of the way to the player.
    window.navigation?.addEventListener(
      'navigate',
      (event) => {
        if (event.navigationType === 'reload' && !event.userInitiated && event.cancelable) event.preventDefault();
      },
      { signal: listeners.signal },
    );
    const current = shown;
    timers.push(
      setTimeout(() => {
        // The page keeps the picture, so that the browser does too.
        current.freshCopy = new Image();
        current.freshCopy.src = freshCopyOf(video);
      }, FETCH_AFTER_MS),
    );
    shown.host = makeElement('div', 'whtv-loading-host');
    document.body.append(shown.host);
    presentIn(shown.host);
    if (isDrawn) {
      shown.picture = picture;
      picture.style.visibility = 'hidden';
    }
    timers.push(setTimeout(hideLoadingScreen, SERVER_WAIT_MS));
    // Back brings this page back as the viewer left it, with the screen still on it. The event also comes at
    // the end of the first load, which a quick click can precede.
    window.addEventListener('pageshow', (event) => event.persisted && hideLoadingScreen(), {
      signal: listeners.signal,
    });
  }

  /**
   * The site's framework compares the page with its own and builds it anew when it finds a stranger in it, which
   * takes longer. It does not look into a shadow root, so on this page the body itself holds the screen's.
   */
  function presentBesidePage() {
    const { body } = document;
    if (!body || shown.screen.isConnected) return;
    presentIn(body);
  }

  /** The player is there to look at once it has a picture, or an error to tell. */
  function followPlayer() {
    if ('leaving' in shown.screen.dataset) {
      if (!shown.screen.isConnected) hideLoadingScreen();
      return;
    }
    presentBesidePage();
    const player = document.querySelector('.video-js');
    if (!player) return;
    if (player.classList.contains('vjs-error') || player.querySelector('video')?.readyState >= 2) leaveLoadingScreen();
    else if (!shown.isPlayerFound) {
      shown.isPlayerFound = true;
      shown.timers.push(setTimeout(leaveLoadingScreen, PICTURE_WAIT_MS));
    }
  }

  /** Go on with the screen on the player page, when a click in the catalog opened it. */
  function resumeLoadingScreen() {
    const video = takeOpeningVideo(stableItemId(location.href));
    if (!video) return;
    const freshCopy = freshCopyOf(video);
    if (freshCopy && isAtHand(freshCopy)) video.image = freshCopy;
    const { listeners, timers } = createShown(video, () => history.back());
    shown.observer = new MutationObserver(followPlayer);
    shown.observer.observe(document, { childList: true, subtree: true, attributeFilter: ['class'] });
    // Media events do not bubble, but the document still sees them on their way down.
    for (const type of ['loadeddata', 'playing', 'error'])
      document.addEventListener(type, followPlayer, { capture: true, signal: listeners.signal });
    timers.push(setTimeout(leaveLoadingScreen, PLAYER_WAIT_MS));
    followPlayer();
  }

  /**
   * The page element went out of the document and came back (`src/features/page-keeper.js`). That shut the screen,
   * and it left the site's own scripts without their page.
   */
  function reopenLoadingScreen() {
    if (shown) {
      shown.isPutBack = true;
      presentIn(shown.host || document.body);
    } else if (Date.now() - stayedAt < STAY_SETTLE_MS) location.reload();
  }

  return { showLoadingScreen, resumeLoadingScreen, hideLoadingScreen, reopenLoadingScreen };
}
