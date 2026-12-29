export const AUTOMATIC_QUALITY = 'auto';
export const NORMAL_SPEED = 1;
export const PLAYBACK_SPEEDS = [0.75, NORMAL_SPEED, 1.25, 1.5, 1.75, 2];

/** A quality choice is `auto`, a picture height such as `1080`, or `1080-light` for its version with less data. */
export function isQualityChoice(value) {
  return typeof value === 'string' && /^(?:auto|\d{3,4}(?:-light)?)$/.test(value);
}

export function isPlaybackSpeed(value) {
  return PLAYBACK_SPEEDS.includes(value);
}

/** The height a version is known by. A widescreen film of 1920 by 804 is sold as 1080p. */
function namedHeight({ width = 0, height = 0 }) {
  return Math.max(height, Math.round((width * 9) / 16));
}

/**
 * The versions to choose from, best first. A height that comes in several versions stands once, as
 * its best one. Only the largest height also offers its lightest version.
 */
export function qualityOptions(levels) {
  const versionsByHeight = new Map();
  levels
    .filter(namedHeight)
    .sort((a, b) => b.bitrate - a.bitrate)
    .forEach((level) => {
      const height = namedHeight(level);
      versionsByHeight.set(height, [...(versionsByHeight.get(height) || []), level]);
    });
  return [...versionsByHeight]
    .sort(([a], [b]) => b - a)
    .flatMap(([height, versions], index) => {
      const best = { id: String(height), height, label: `${height}p`, level: versions[0] };
      if (index > 0 || versions.length < 2) return [best];
      return [best, { ...best, id: `${height}-light`, label: `${height}p Low`, level: versions.at(-1) }];
    });
}

/** The version that stands for a choice made on another video: the same one, or else the next smaller height. */
export function qualityOptionFor(choice, options) {
  if (choice === AUTOMATIC_QUALITY) return null;
  const height = Number.parseInt(choice, 10);
  return (
    options.find((option) => option.id === choice) ||
    options.find((option) => option.height <= height) ||
    options.at(-1) ||
    null
  );
}
