import { actionButton } from '../../../../components/icons.js';
import {
  SETTINGS_CHANGELOG_URL,
  SETTINGS_ISSUES_URL,
  SETTINGS_RELEASE_URL,
  SETTINGS_REPOSITORY_URL,
  SETTINGS_VERSION,
} from '../../../settings.js';
import { externalLink, keyCaps, settingRow } from './controls.js';

function groupButton(group, label, iconName) {
  const button = actionButton('settings-group', label, iconName);
  button.dataset.group = group;
  return button;
}

const guide = () => [
  settingRow(
    'Find a Video',
    'Search looks in titles, series, descriptions, and topics. The buttons above the results choose where it looks.',
  ),
  settingRow(
    'Save It for Later',
    'Choose the bookmark on a video to put it on your Watchlist. On a touch screen, open More on the video first.',
  ),
  settingRow(
    'Mark What You Have Watched',
    'Redux cannot see how far you played a video, so mark it yourself with the check mark beside the bookmark.',
  ),
  settingRow('Continue a Series', 'Home offers the next episode of each series you have started.'),
  settingRow(
    'Hide What You Have Watched',
    'Set Viewing Status above the videos to Unwatched. On a phone it is behind the Filters button.',
  ),
  settingRow('Move to Another Browser', 'Save a backup here, then open Settings there and add it.', [
    groupButton('lists', 'Your Lists', 'bookmark'),
  ]),
];

const shortcuts = () => [
  settingRow('Search', 'From anywhere on the page.', [keyCaps(['/'])]),
  settingRow('Clear the Search', 'While you type in the search field.', [keyCaps(['Esc'])]),
  settingRow('Skip the Menu', 'On a page you just opened. It goes to the first video on screen.', [
    keyCaps(['Tab', 'Enter']),
  ]),
  settingRow('Move Between Videos', 'Once a video is selected.', [keyCaps(['←', '↑', '↓', '→'])]),
  settingRow('Play the Selected Video', '', [keyCaps(['Enter'])]),
  settingRow('Close a Window', 'Such as Settings or the details of a video.', [keyCaps(['Esc'])]),
];

const problems = () => [
  settingRow(
    'My Lists Are Empty',
    'They belong to one browser. Another browser, a private window, or clearing its data starts without them. A backup brings them back.',
    [groupButton('lists', 'Your Lists', 'bookmark')],
  ),
  settingRow('A Video, an Image, or a Count Is Wrong', 'Catalog has a button for each of these.', [
    groupButton('catalog', 'Catalog', 'film'),
  ]),
  settingRow(
    'A Video Does Not Play',
    'Warhammer TV runs the player. See whether the video plays without Redux. Reload the page to come back.',
    [actionButton('original', 'Original Site', 'external')],
  ),
  settingRow(
    'My Changes Are Not Kept',
    'The browser is not storing data for Warhammer TV. This is usual in a private window or when its storage is full.',
  ),
  settingRow('Something Else', `Say what you did, what happened, and that you use version ${SETTINGS_VERSION}.`, [
    externalLink('Report a Problem', SETTINGS_ISSUES_URL),
  ]),
];

const about = () => [
  settingRow(
    `WTV Redux ${SETTINGS_VERSION}`,
    'A userscript that adds a searchable catalog and personal lists to Warhammer TV.',
    [externalLink("What's New", SETTINGS_CHANGELOG_URL)],
  ),
  settingRow('Use Warhammer TV Without Redux', 'Shows the site as it is. Reload the page to bring Redux back.', [
    actionButton('original', 'Original Site', 'external'),
  ]),
  settingRow('Update Redux', 'Download the newest file and install it over this one. Your lists stay.', [
    externalLink('Latest Version', SETTINGS_RELEASE_URL),
  ]),
  settingRow(
    'Your Data',
    'Your lists and settings are stored in this browser and sent nowhere. Redux has no account and no tracking.',
  ),
  settingRow(
    'Your Warhammer TV Account',
    'Signing in, subscriptions, and playback stay with Warhammer TV. Redux does not unlock any video.',
  ),
  settingRow('Source Code', 'Everything Redux does is open to read.', [
    externalLink('GitHub', SETTINGS_REPOSITORY_URL),
  ]),
];

/** The pages of Help and About: an id, a name, and the function that builds its rows. */
export const HELP_PAGES = [
  ['guide', 'How To', guide],
  ['shortcuts', 'Shortcuts', shortcuts],
  ['problems', 'Fix a Problem', problems],
  ['about', 'About', about],
];
