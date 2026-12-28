import { HERO_CYCLE_MS, HERO_DESCRIPTION_MAX_CHARS, HERO_SWAP_MS } from '../../../constants.js';
import { icon, setImage, setText } from '../../../components/icons.js';
import { patchSaveButton, patchWatchedButton } from '../../../components/media-card.js';
import { episodeOf, episodeTitle, nextUnwatched, watchedCount } from '../../../features/collection-parts.js';
import { renderMetadata } from '../../../features/metadata.js';
import { isWatched, readStore } from '../../../state/store.js';
import { PHONE_QUERY } from '../../../utils/dom.js';

function truncateDescription(text) {
  if (text.length <= HERO_DESCRIPTION_MAX_CHARS) return text;
  const cut = text.slice(0, HERO_DESCRIPTION_MAX_CHARS);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > HERO_DESCRIPTION_MAX_CHARS / 2 ? cut.slice(0, lastSpace) : cut).replace(/[\s,.;:]+$/, '')}…`;
}

/** The video a collection's banner offers. A `isStory` collection starts at its first episode. */
export function selectCollectionHeroItem(items, store, { isStory = false } = {}) {
  const eligible = items.filter((item) => item.image);
  const inProgress = eligible.find((item) => item.progress > 0 && item.progress < 100 && !isWatched(store, item));
  if (inProgress) return inProgress;
  const hasHistory = items.some((item) => item.progress >= 100 || isWatched(store, item));
  const next = isStory || hasHistory ? nextUnwatched(eligible, store) : null;
  if (next) return next;
  if (isStory) return eligible[0] || null;
  return eligible.reduce((latest, item) => {
    if (!latest) return item;
    const latestDate = Date.parse(latest.releaseDate || '');
    const itemDate = Date.parse(item.releaseDate || '');
    if (!Number.isFinite(itemDate)) return latest;
    return !Number.isFinite(latestDate) || itemDate > latestDate ? item : latest;
  }, null);
}

function collectionForItem(context, item, active) {
  const collection = active || context.knownSeriesItem(item.parentSeriesId);
  const title = collection?.title || item.series || '';
  const href = collection?.href || item.seriesHref || '';
  return title && href ? { title, href } : null;
}

function heroTopics(item, collection) {
  const repeated = new Set(
    [item.title, item.series, collection?.title, ...(item.categories || [])]
      .filter(Boolean)
      .map((value) => value.toLocaleLowerCase()),
  );
  return (item.keywords || []).filter((keyword) => !repeated.has(keyword.toLocaleLowerCase())).slice(0, 3);
}

/** The featured banner above the grid and its timed rotation. */
export function createHero(context) {
  const { state } = context;
  // What the last render was given, so that a rotation between renders shows the same titles.
  let shown = [[]];

  /** Show the shimmer placeholder until the banner artwork decodes, so it fades in instead of popping. */
  function syncHeroImageLoading() {
    const image = state.refs.heroImage;
    state.refs.hero.dataset.imageLoading = String(!image.hidden && !image.classList.contains('whtv-img-loaded'));
  }

  /** On Home the line above the title says why the video is there, so it is no link, and the facts name the collection. */
  function renderHomeCopy({ upNext }, item, collection) {
    const { series } = context;
    const { heroEyebrow, heroTitle, heroMetadata } = state.refs;
    heroEyebrow.hidden = false;
    heroEyebrow.removeAttribute('href');
    if (!upNext) {
      setText(heroEyebrow, 'New Release');
      renderMetadata(heroMetadata, [item.year, series.runtimeText(item), collection?.title]);
      return;
    }
    setText(heroEyebrow, upNext.collection ? `Up Next in ${upNext.collection}` : 'Up Next');
    setText(heroTitle, upNext.title);
    renderMetadata(heroMetadata, [
      series.runtimeText(item),
      upNext.steps ? `${upNext.steps.done} of ${upNext.steps.total} watched` : '',
    ]);
  }

  /** The collections that `releases` names, in its order, or all of them when a filter leaves out every one of those. */
  function featuredCollections(items, releases) {
    const byId = new Map(items.map((item) => [context.series.seriesId(item), item]));
    const featured = [...releases.keys()].map((id) => byId.get(id)).filter((item) => item?.image);
    return featured.length ? featured : items;
  }

  /**
   * `layout` is the open collection's page, from `collectionLayout`, and `home` is Home, from `homeLayout`.
   * `releases` is for the Collections page, from `newestReleases`: why the banner shows a collection.
   */
  function renderHero(items, layout = null, home = null, releases = null) {
    const { series } = context;
    const refs = state.refs;
    if (!refs.hero) return;
    shown = [items, layout, home, releases];
    const active = series.activeSeries();
    const store = readStore();
    const stories = (layout?.sections || []).filter((section) => section.isStory);
    const isStory = stories.length > 0;
    const collectionItems = (isStory ? stories : layout?.sections || []).flatMap((section) => section.items);
    const eligible = active
      ? [layout?.hasBanner && selectCollectionHeroItem(collectionItems, store, { isStory })].filter(Boolean)
      : (home?.featured || (releases ? featuredCollections(items, releases) : items)).filter((item) => item.image);
    // The episodes known before a collection loads are a partial list, so a pick made from them
    // can differ from the settled pick. Hold the placeholder until the collection settles.
    const isLoading = Boolean(active && state.seriesData.get(series.seriesId(active))?.status === 'loading');
    state.heroCandidates = eligible.map((item) => item.id);
    // A search leads with its results.
    refs.hero.hidden =
      !state.showHero || Boolean(state.query.trim()) || (!eligible.length && !(isLoading && layout?.hasBanner));
    refs.hero.dataset.loading = String(isLoading);
    refs.hero.setAttribute('aria-busy', String(isLoading));
    if (isLoading) refs.hero.setAttribute('aria-label', 'Loading Featured Title from This Collection');
    refs.hero.inert = isLoading;
    if (isLoading || !eligible.length) return;
    if (!state.heroCandidates.includes(state.heroId)) state.heroId = state.heroCandidates[0];
    const item = eligible.find((candidate) => candidate.id === state.heroId) || context.itemById(state.heroId);
    const collection = collectionForItem(context, item, active);
    refs.hero.setAttribute(
      'aria-label',
      isLoading
        ? 'Loading Featured Title from This Collection'
        : collection
          ? `Featured Title from ${collection.title}`
          : 'Featured Title',
    );
    state.heroId = item.id;
    setImage(refs.heroImage, item.image);
    syncHeroImageLoading();
    const isSeries = item.type === 'Series';
    const release = isSeries ? releases?.get(series.seriesId(item)) : null;
    // The page of a collection has its name as the title, so the banner there does not repeat it.
    refs.heroEyebrow.hidden = !release && Boolean(active || !collection);
    if (release) {
      refs.heroEyebrow.removeAttribute('href');
      setText(refs.heroEyebrow, `New Release: ${release.title}`);
    } else if (collection) {
      refs.heroEyebrow.href = collection.href;
      setText(refs.heroEyebrow, collection.title);
    }
    setText(refs.heroTitle, isStory ? episodeTitle(item) : item.title);
    // The compact banner of a phone leaves the topics to the details, and the episode's number to the title.
    const isCompact = matchMedia(PHONE_QUERY).matches;
    const topics = isCompact ? [] : heroTopics(item, collection);
    const seen = isStory ? watchedCount(collectionItems, store) : 0;
    const isUpNext = isStory && !isWatched(store, item);
    if (isUpNext) {
      refs.heroEyebrow.hidden = false;
      refs.heroEyebrow.removeAttribute('href');
      setText(refs.heroEyebrow, seen ? 'Up Next' : 'Start Here');
    }
    renderMetadata(refs.heroMetadata, [
      stories.length > 1 ? stories.find((section) => section.items.includes(item)).title : '',
      item.year,
      series.seriesCountLabel(item),
      series.runtimeText(item),
      isStory ? item.ageRating : '',
      // The heading of a single season gives this count itself.
      stories.length > 1 ? `${seen} of ${collectionItems.length} episodes watched` : '',
      topics.length && !isStory ? `Topics: ${topics.join(', ')}` : '',
    ]);
    if (home) renderHomeCopy(home, item, collection);
    setText(refs.heroDescription, truncateDescription(item.description || ''));
    refs.heroPlay.href = item.href;
    refs.heroPlay.querySelector('.whtv-icon').replaceWith(icon(isSeries ? 'film' : 'play'));
    setText(
      refs.heroPlay.querySelector('span'),
      isSeries
        ? 'View Episodes'
        : item.progress > 0 && item.progress < 100
          ? 'Resume'
          : isUpNext && !isCompact
            ? `Watch Episode ${episodeOf(item).number}`
            : 'Watch Now',
    );
    // Up Next stays on an opened video until it is marked watched, so its banner has the button for that.
    refs.heroWatched.hidden = !active && !home?.upNext;
    refs.heroWatched.dataset.id = item.id;
    patchWatchedButton(refs.heroWatched, item, store, true);
    refs.heroSave.hidden = !home;
    refs.heroSave.dataset.id = item.id;
    patchSaveButton(refs.heroSave, item, store, true);
    setText(refs.heroPosition, `${state.heroCandidates.indexOf(item.id) + 1} of ${state.heroCandidates.length}`);
    refs.heroPager.hidden = state.heroCandidates.length < 2;
    const isStill = matchMedia('(prefers-reduced-motion: reduce)').matches;
    refs.heroPause.disabled = isStill;
    refs.heroPause.title = isStill ? 'The banner does not rotate because your system asks for reduced motion.' : '';
    // An SVG element has no `hidden` property, so set the attribute.
    const ringWasHidden = refs.heroRing.hasAttribute('hidden');
    const isRingHidden = refs.heroRing.toggleAttribute('hidden', state.heroCandidates.length < 2);
    if (ringWasHidden && !isRingHidden) restartHeroCycle();
  }

  function advanceHero(direction = 1) {
    const ids = state.heroCandidates || [];
    const hero = state.refs.hero;
    if (ids.length < 2 || !hero) return;
    const nextId = ids[(Math.max(0, ids.indexOf(state.heroId)) + direction + ids.length) % ids.length];
    const token = (state.heroSwapToken = (state.heroSwapToken || 0) + 1);
    hero.dataset.swapping = 'true';
    // Fade out while the next artwork preloads so the fade-in shows a painted image, not a blank frame.
    const preload = new Promise((resolve) => {
      const image = new Image();
      image.onload = image.onerror = resolve;
      image.src = context.itemById(nextId)?.image || '';
      setTimeout(resolve, HERO_SWAP_MS * 4);
    });
    const fade = new Promise((resolve) => {
      clearTimeout(state.heroSwapTimer);
      state.heroSwapTimer = setTimeout(resolve, HERO_SWAP_MS);
    });
    Promise.all([fade, preload]).then(() => {
      if (!state.mounted || token !== state.heroSwapToken) return;
      state.heroId = nextId;
      renderHero(...shown);
      delete hero.dataset.swapping;
      restartHeroCycle();
    });
  }

  function restartHeroCycle() {
    const ring = state.refs.heroRing;
    if (!ring) return;
    delete ring.dataset.running;
    void ring.getBoundingClientRect();
    ring.dataset.running = 'true';
  }

  function startHeroRotation() {
    const refs = state.refs;
    refs.hero.style.setProperty('--hero-cycle', `${HERO_CYCLE_MS}ms`);
    refs.hero.style.setProperty('--hero-swap', `${HERO_SWAP_MS}ms`);
    refs.hero.dataset.paused = String(Boolean(state.heroPaused));
    refs.heroImage.addEventListener('load', syncHeroImageLoading);
    refs.heroImage.addEventListener('error', syncHeroImageLoading);
    // Hover, focus, and the pause button hold the ring animation in CSS, so its end is the only tick.
    refs.heroRing.addEventListener('animationend', () => {
      if (!state.mounted || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      if (state.heroPaused || document.hidden || refs.dialog?.open || refs.hero.hidden) {
        restartHeroCycle();
        return;
      }
      advanceHero();
    });
    restartHeroCycle();
  }

  return { renderHero, advanceHero, startHeroRotation };
}
