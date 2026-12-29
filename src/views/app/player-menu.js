import { icon } from '../../components/icons.js';
import { installMenuBehavior } from '../../components/navbar.js';
import { applyAccent } from '../../features/accent.js';
import {
  AUTOMATIC_QUALITY,
  NORMAL_SPEED,
  PLAYBACK_SPEEDS,
  qualityOptionFor,
  qualityOptions,
} from '../../features/playback.js';
import { readStore, savePreference } from '../../state/store.js';
import { makeElement } from '../../utils/dom.js';

const MENUS_CLASS = 'whtv-player-menus';
const VERSION_CHECK_MS = 500;

/** The video.js player of an element, when it still has all that the menus use. */
function playerOf(element) {
  const { player } = element;
  const isUsable = ['qualityLevels', 'playbackRate', 'defaultPlaybackRate', 'userActive', 'on', 'off'].every(
    (method) => typeof player?.[method] === 'function',
  );
  return isUsable ? player : null;
}

const megabits = (level) => `${(level.bitrate / 1e6).toFixed(1)} Mbps`;

/** A button that always shows its choice, and the menu it opens. */
function makeMenu({ player, label, iconName, onChoose }) {
  const menu = makeElement('details', 'whtv-player-menu');
  const toggle = makeElement('summary');
  const choice = makeElement('span', 'whtv-player-choice');
  toggle.append(icon(iconName), choice);
  const options = makeElement('fieldset', 'whtv-player-options');
  // A press on a choice would otherwise focus the player around the menu, which closes the menu first.
  options.tabIndex = -1;
  menu.append(toggle, options);
  installMenuBehavior(menu, toggle);

  function setEntries(entries) {
    options.replaceChildren(makeElement('legend', '', label));
    entries.forEach(([value, text, detail = '']) => {
      const row = makeElement('label');
      const input = makeElement('input');
      input.type = 'radio';
      input.name = `whtv-${label}-${player.id()}`;
      input.value = value;
      row.append(input, makeElement('span', '', text), makeElement('span', 'whtv-player-detail', detail));
      options.append(row);
    });
  }

  function show(value, text) {
    options.querySelectorAll('input').forEach((input) => {
      input.checked = input.value === String(value);
    });
    choice.textContent = text;
    toggle.title = `${label}: ${text}`;
    toggle.setAttribute('aria-label', toggle.title);
  }

  menu.addEventListener('change', ({ target }) => {
    onChoose(target.value);
    if (menu.dataset.browsing) return;
    menu.open = false;
    // The site's own keys, such as Space to pause, work again once nothing in the menu has focus.
    document.activeElement?.blur();
  });
  return { menu, options, setEntries, show };
}

/**
 * Speed and Quality menus in the control bar of the site's own player. They only choose among what the
 * player lists. A player without those lists stays as the site made it.
 */
export function createPlayerMenu(context) {
  const { state } = context;
  const cleanups = new Map();
  let observer = null;
  let listeners = null;
  let isClosingPress = false;

  function addMenus(player, controlBar) {
    const { prefs } = readStore();
    let quality = prefs.playerQuality;
    let speed = prefs.playerSpeed;
    let levels = null;
    let options = [];
    let refused = new Set();
    let awaited = null;

    const menus = makeElement('div', MENUS_CLASS);
    applyAccent(menus, prefs.accent);
    const speedMenu = makeMenu({
      player,
      label: 'Speed',
      iconName: 'speed',
      onChoose(value) {
        speed = Number(value);
        savePreference(state, 'playerSpeed', speed);
        applySpeed();
      },
    });
    const qualityMenu = makeMenu({
      player,
      label: 'Quality',
      iconName: 'settings',
      onChoose(value) {
        quality = value;
        savePreference(state, 'playerQuality', quality);
        applyQuality();
        showQuality();
      },
    });
    speedMenu.setEntries(PLAYBACK_SPEEDS.map((value) => [value, value === NORMAL_SPEED ? 'Normal' : `${value}×`]));
    menus.append(speedMenu.menu, qualityMenu.menu);

    function applySpeed() {
      player.defaultPlaybackRate(speed);
      player.playbackRate(speed);
      speedMenu.show(speed, `${speed}×`);
    }

    function applyQuality() {
      const chosen = qualityOptionFor(quality, options)?.level;
      const versions = Array.from(levels);
      const isWanted = (level) => !chosen || level === chosen;
      if (versions.every((level) => refused.has(level) || level.enabled === isWanted(level))) return;
      const playing = levels[levels.selectedIndex];
      // The player goes to the version that was turned on last. Automatic goes on from the one that plays now.
      const next = chosen || playing;
      awaited = playing && next !== playing ? next : null;
      markFastSwitch(Boolean(awaited));
      versions.forEach((level) => {
        level.enabled = isWanted(level);
      });
      if (!next) return;
      next.enabled = false;
      next.enabled = true;
      // Automatic can already load the chosen version, with up to half a minute of another one still before it.
      if (chosen === playing && isOtherVersionAhead(chosen)) streamController()?.runFastQualitySwitch_?.();
    }

    // The player has no public way to drop the video it has loaded. Without these private parts of it, a choice
    // still counts, and shows once that video has played.
    const streamController = () => player.tech?.(true)?.vhs?.playlistController_;

    /**
     * On a switch the player drops what it loaded in the old version only while this mark is set. It sets the
     * mark too late by itself when it goes back to a version it had before.
     */
    function markFastSwitch(isFast) {
      const controller = streamController();
      if (controller) controller.waitingForFastQualityPlaylistReceived_ = isFast;
    }

    /** The loaded pieces of the video from this moment on. The player notes in a track which version each is from. */
    function piecesAhead() {
      const track = Array.from(player.textTracks?.() || []).find(({ label }) => label === 'segment-metadata');
      return Array.from(track?.cues || []).filter(({ endTime }) => endTime > player.currentTime());
    }

    const isOtherVersionAhead = (level) => piecesAhead().some(({ value }) => value?.playlist !== level.id);

    /** The version on screen. The one the player loads now can be far ahead of it. */
    function versionOnScreen() {
      const piece = piecesAhead().find(({ startTime }) => startTime <= player.currentTime());
      return Array.from(levels).find(({ id }) => id === piece?.value?.playlist) || levels[levels.selectedIndex];
    }

    function handleSwitch() {
      showQuality();
      if (!awaited || levels[levels.selectedIndex] !== awaited) return;
      awaited = null;
      // The player sets the mark once more after this event, and would drop the video again at its next switch.
      queueMicrotask(() => markFastSwitch(false));
    }

    /** Show the chosen version, and beside Automatic the one on screen. */
    function showQuality() {
      const chosen = qualityOptionFor(quality, options);
      qualityMenu.show(chosen?.id || AUTOMATIC_QUALITY, chosen?.label || 'Auto');
      showVersionOnScreen();
    }

    function showVersionOnScreen() {
      const shown = !qualityOptionFor(quality, options) && versionOnScreen();
      const current = shown && (options.find(({ level }) => level === shown) || qualityOptions([shown])[0]);
      const text = current ? `${current.label} Now` : '';
      const detail = qualityMenu.options.querySelector('.whtv-player-detail');
      if (detail.textContent !== text) detail.textContent = text;
    }

    function readLevels() {
      options = qualityOptions(Array.from(levels).filter((level) => !refused.has(level)));
      qualityMenu.setEntries([
        [AUTOMATIC_QUALITY, 'Automatic'],
        ...options.map(({ id, label, level }) => [id, label, megabits(level)]),
      ]);
      applyQuality();
      showQuality();
      // With one version or none there is nothing to choose.
      qualityMenu.menu.hidden = options.length < 2;
    }

    /**
     * The player can rule a version out, as when its copy protection does not allow it on this device. That
     * version stays off when it is turned on, and no event tells. It leaves the menu, and the next best plays.
     */
    function checkRefusals() {
      const chosen = qualityOptionFor(quality, options)?.level;
      const found = (chosen ? [chosen] : Array.from(levels)).filter((level) => !level.enabled);
      const next = new Set(chosen ? [...refused, ...found] : found);
      if (next.size === refused.size && found.every((level) => refused.has(level))) return;
      refused = next;
      readLevels();
    }

    let isReadQueued = false;
    function queueRead() {
      // The player adds its versions one by one.
      if (isReadQueued) return;
      isReadQueued = true;
      queueMicrotask(() => {
        isReadQueued = false;
        if (cleanups.has(menus)) readLevels();
      });
    }

    function releaseLevels() {
      levels?.off('addqualitylevel', queueRead);
      levels?.off('change', handleSwitch);
    }

    /** Every video brings its own versions, sometimes in a new list, and starts at the default speed. */
    function followVideo() {
      const current = player.qualityLevels();
      if (current !== levels) {
        releaseLevels();
        levels = current;
        levels.on('addqualitylevel', queueRead);
        levels.on('change', handleSwitch);
      }
      readLevels();
      if (speed !== NORMAL_SPEED) applySpeed();
    }

    // The control bar hides when the pointer rests, and would take an open menu with it.
    function keepShown() {
      if (speedMenu.menu.open || qualityMenu.menu.open) player.userActive(true);
    }

    function removeMenus() {
      cleanups.delete(menus);
      clearInterval(versionTimer);
      releaseLevels();
      player.off(['loadstart', 'loadedmetadata'], followVideo);
      player.off('userinactive', keepShown);
      player.off('dispose', removeMenus);
      menus.remove();
    }

    cleanups.set(menus, removeMenus);
    player.on(['loadstart', 'loadedmetadata'], followVideo);
    player.on('userinactive', keepShown);
    player.on('dispose', removeMenus);
    speedMenu.show(speed, `${speed}×`);
    followVideo();
    const versionTimer = setInterval(() => {
      checkRefusals();
      showVersionOnScreen();
    }, VERSION_CHECK_MS);
    const fullscreen = controlBar.querySelector(':scope > .vjs-fullscreen-control');
    if (fullscreen) fullscreen.before(menus);
    else controlBar.append(menus);
  }

  function findPlayers() {
    document.querySelectorAll('.video-js').forEach((element) => {
      const controlBar = element.querySelector('.vjs-control-bar');
      if (!controlBar || controlBar.querySelector(`.${MENUS_CLASS}`)) return;
      const player = playerOf(element);
      if (player) addMenus(player, controlBar);
    });
    // The site can also rebuild the page around a player it keeps. The menus stay then, and the styles go.
    if (cleanups.size) context.addStyle();
  }

  const openMenu = () => document.querySelector(`.${MENUS_CLASS} details[open]`);

  /** The site reads keys before the page's own controls do, and would pause the video on Space. */
  function handleKeydown(event) {
    const menu = openMenu();
    if (event.key === 'Escape' && menu) {
      event.preventDefault();
      event.stopPropagation();
      menu.open = false;
      menu.querySelector('summary').focus();
    } else if (event.key === ' ' && event.target.closest?.(`.${MENUS_CLASS} summary`)) event.stopPropagation();
  }

  /** A press on the picture closes an open menu and nothing else. Its click would pause the video too. */
  function handlePointerdown(event) {
    const menu = openMenu();
    const isOutside = Boolean(menu) && !menu.contains(event.target);
    if (isOutside) menu.open = false;
    isClosingPress = isOutside && event.target instanceof HTMLVideoElement;
  }

  function handleClick(event) {
    if (isClosingPress) event.stopPropagation();
    isClosingPress = false;
  }

  function startPlayerMenu() {
    if (observer) return;
    // The site adds its player after the page loads, and a new one for the next video. It can also replace
    // the whole page while it starts, body included, so only the document itself is safe to watch.
    observer = new MutationObserver(findPlayers);
    observer.observe(document, { childList: true, subtree: true });
    listeners = new AbortController();
    window.addEventListener('keydown', handleKeydown, { capture: true, signal: listeners.signal });
    window.addEventListener('pointerdown', handlePointerdown, { capture: true, signal: listeners.signal });
    window.addEventListener('click', handleClick, { capture: true, signal: listeners.signal });
    findPlayers();
  }

  function stopPlayerMenu() {
    observer?.disconnect();
    observer = null;
    listeners?.abort();
    listeners = null;
    cleanups.forEach((removeMenus) => removeMenus());
  }

  return { startPlayerMenu, stopPlayerMenu };
}
