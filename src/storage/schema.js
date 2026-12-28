import { defaultStore } from '../constants.js';

// Version 3 added `opened`, the videos the viewer opened last. An older store starts without any.
export const CURRENT_SCHEMA_VERSION = 3;

const recordOf = (value) => (value && typeof value === 'object' && !Array.isArray(value) ? value : {});

export function normalizeStore(value) {
  const source = recordOf(value);
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    saved: recordOf(source.saved),
    watched: recordOf(source.watched),
    opened: recordOf(source.opened),
    prefs: {
      ...defaultStore.prefs,
      ...(source.prefs && typeof source.prefs === 'object' ? source.prefs : {}),
    },
  };
}
