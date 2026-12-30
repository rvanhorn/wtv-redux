export const APP_ID = 'whtv-redux-app';
export const STYLE_ID = 'whtv-redux-style';
export const STORAGE_KEY = 'whtv-better-ui';
export const SERIES_CACHE_KEY = 'whtv-redux-series-counts-v1';
export const PLAYER_PATH = '/player';
export const ALL_TITLES = 'All Titles';
export const OTHER_VIDEOS = 'Other Videos';
export const MAX_LOAD_ATTEMPTS = 12;
export const SOURCE_REFRESH_DELAY = 650;
export const HERO_CYCLE_MS = 12000;
export const HERO_SWAP_MS = 320;
export const HERO_DESCRIPTION_MAX_CHARS = 220;
export const HOME_DATA_PATH = '/_root.data?_routes=routes%2F_index';
export const seriesDataPath = (id) => `/series/${id}.data?_routes=routes%2F%24`;
export const HOME_DATA_TIMEOUT_MS = 12000;
export const HOME_DATA_MAX_CHARS = 8 * 1024 * 1024;
export const SERIES_CACHE_TTL = 6 * 60 * 60 * 1000;
export const SERIES_TIMEOUT = 12000;
// The site answers too many requests with HTTP 429, for its own pages too.
export const SERIES_REQUEST_GAP_MS = 200;
export const SERIES_AUTO_LIMIT = 60;
export const NEW_RELEASES = 'New Releases';
export const SECTION_NAMES = [
  NEW_RELEASES,
  'Animations',
  'Catch Up On: Tale of Four Gamers',
  'Top Ten This Week',
  'Gaming',
  'Painting & Building',
  'Lore',
  'Specials',
  'Cinematic Trailers',
  'Listen While You Paint',
];

export const COLLECTION_SORTS = ['page', 'alphabetical', 'updated'];

export const FILTER_KEYS = [
  'mode',
  'query',
  'category',
  'type',
  'status',
  'year',
  'sort',
  'heroId',
  'season',
  'expandedShelf',
];

export const defaultStore = {
  saved: {},
  watched: {},
  opened: {},
  prefs: {
    sort: 'recommended',
    view: 'grid',
    showHero: true,
    accent: 'gold',
    collectionSort: 'page',
    loadingScreen: 'doors',
    playerQuality: 'auto',
    playerSpeed: 1,
  },
};

export function createState() {
  return {
    items: [],
    query: '',
    expandedShelf: '',
    hasOpenedVideo: false,
    category: ALL_TITLES,
    sort: 'recommended',
    view: 'grid',
    collectionSort: 'page',
    loadingScreen: 'doors',
    mode: 'home',
    type: 'Episode',
    status: 'all',
    year: 'all',
    showHero: true,
    accent: 'gold',
    heroId: '',
    detailId: '',
    detailItem: null,
    dialogTrigger: null,
    settingsOpen: false,
    isCheckingCatalog: false,
    cardNodes: new Map(),
    collectionNodes: new Map(),
    activeSeriesId: '',
    season: 'all',
    browseSnapshot: null,
    historyStep: 0,
    stepSnapshots: new Map(),
    seriesData: new Map(),
    catalogSeries: new Map(),
    catalogVideos: new Map(),
    catalogStatus: 'idle',
    seriesPending: new Set(),
    seriesQueue: [],
    seriesRequests: new Map(),
    seriesAutoCount: 0,
    seriesObserver: null,
    seriesPumpTimer: null,
    heroContext: '',
    heroPaused: false,
    heroSwapTimer: null,
    heroSwapToken: 0,
    heroCandidates: [],
    overlayHistoryWrite: false,
    overlayHash: '',
    pendingImport: null,
    undoAction: null,
    searchTimer: null,
    filterSkeletonTimer: null,
    toastTimer: null,
    refreshQueuedAt: 0,
    storageWarningShown: false,
    disabled: false,
    mounted: false,
    refs: {},
    observer: null,
    refreshTimer: null,
    loadTimer: null,
    loadAttempt: 0,
    sourceStatus: 'loading',
    routeKey: '',
    sourceSignature: '',
    apiItems: [],
    domItems: [],
    apiStatus: 'idle',
    apiAttempted: false,
    apiRequest: null,
    apiEpoch: 0,
    domLoading: false,
    scrollMemory: new Map(),
    scrollSaveTimer: null,
    historyHooked: false,
    inertOriginal: new Map(),
  };
}
