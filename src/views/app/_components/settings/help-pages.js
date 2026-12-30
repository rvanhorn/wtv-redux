import { actionButton } from '../../../../components/icons.js';
import { makeElement } from '../../../../utils/dom.js';
import {
  SETTINGS_CHANGELOG_URL,
  SETTINGS_ISSUES_URL,
  SETTINGS_RELEASE_URL,
  SETTINGS_REPOSITORY_URL,
  SETTINGS_VERSION,
} from '../../../settings.js';
import { externalLink, keyCaps, settingRow } from './controls.js';
import { FEATURE_PICTURES, keyboardDrawing, wallOfCovers } from './help-pictures.js';

// A touch screen has other controls, so two tips say it in their own words there.
const TIPS = [
  {
    picture: 'find',
    title: 'Find a Video',
    text: 'Type a title, a faction, or a technique. Then choose where to look: every video, your Watchlist, or Watched.',
  },
  {
    picture: 'save',
    title: 'Save It for Later',
    text: 'Press the bookmark on a video. It waits for you in My Watchlist until you take it off.',
    touchText: 'Press the three dots on a video, then Add to Watchlist. It waits for you there until you take it off.',
  },
  {
    picture: 'track',
    title: 'Keep Your Place in a Series',
    text: 'Redux does not mark episodes for you. Press the check mark on one you have seen, and Home offers the next.',
  },
  {
    picture: 'hide',
    title: 'Hide What You Have Seen',
    text: 'Open Viewing Status above the videos and choose Unwatched. What you marked watched leaves the page.',
    touchText:
      'Open Filters above the videos and set Viewing Status to Unwatched. What you marked watched leaves the page.',
  },
  {
    picture: 'player',
    title: 'Set the Speed and Quality',
    text: 'The video player has a menu for each at its lower right. The next video keeps what you chose.',
  },
  {
    picture: 'loading',
    title: 'Choose a Loading Screen',
    text: 'It covers the wait for the player. In Settings, open Display and choose Blast Doors or Classic.',
  },
];

const SHORTCUTS = [
  [['/'], 'Search'],
  [['Tab', 'Enter'], 'Skip to the Videos'],
  [['←', '↑', '↓', '→'], 'Move Between Videos'],
  [['Enter'], 'Play It'],
  [['Esc'], 'Close a Window or Clear the Search'],
];

function guide(artwork) {
  const tips = makeElement('div', 'whtv-help-tips');
  for (const { picture, title, text, touchText } of TIPS) {
    const tip = makeElement('div');
    tip.append(
      FEATURE_PICTURES[picture](artwork),
      makeElement('h4', 'whtv-help-title', title),
      makeElement('p', touchText ? 'whtv-for-pointer' : '', text),
    );
    if (touchText) tip.append(makeElement('p', 'whtv-for-touch', touchText));
    tips.append(tip);
  }
  return [tips];
}

function shortcuts() {
  const list = makeElement('div', 'whtv-help-shortcuts');
  for (const [keys, label] of SHORTCUTS) {
    const shortcut = makeElement('div');
    shortcut.append(keyCaps(keys), makeElement('span', 'whtv-setting-title', label));
    list.append(shortcut);
  }
  return [keyboardDrawing(), list];
}

function aboutBanner(artwork) {
  const banner = makeElement('div', 'whtv-about');
  const name = makeElement('h4', 'whtv-about-name', 'Warhammer TV');
  name.append(' ', makeElement('span', '', 'Redux'));
  const links = makeElement('div', 'whtv-about-links');
  links.append(
    externalLink("What's New", SETTINGS_CHANGELOG_URL, 'new', 'whtv-button whtv-primary'),
    externalLink('Latest Version', SETTINGS_RELEASE_URL, 'download'),
    externalLink('GitHub', SETTINGS_REPOSITORY_URL, 'code'),
  );
  const summary = makeElement('div');
  summary.append(
    makeElement('p', 'whtv-setting-title', `Version ${SETTINGS_VERSION}`),
    makeElement(
      'p',
      '',
      'One searchable catalog for Warhammer TV, with your own lists and your place in every series.',
    ),
  );
  banner.append(wallOfCovers(artwork), name, summary, links);
  return banner;
}

function about(artwork) {
  const openLists = actionButton('settings-group', 'Open Your Lists', 'bookmark');
  openLists.dataset.group = 'lists';
  return [
    aboutBanner(artwork),
    settingRow(
      'Your Data',
      'Your lists and settings stay in this browser, and Redux sends them nowhere. Your account stays with Warhammer TV.',
      [openLists],
    ),
    settingRow('Use the Site Without Redux', 'Shows Warhammer TV as it is. Reload to come back.', [
      actionButton('original', 'Original Site', 'external'),
    ]),
    settingRow('Something Not Working?', 'Tell us what you did and what happened.', [
      externalLink('Report a Problem', SETTINGS_ISSUES_URL, 'report'),
    ]),
  ];
}

/** The pages of Help and About: an id, a name, and the function that builds it from `artwork(index)`. */
export const HELP_PAGES = [
  ['guide', 'How To', guide],
  ['shortcuts', 'Shortcuts', shortcuts],
  ['about', 'About', about],
];
