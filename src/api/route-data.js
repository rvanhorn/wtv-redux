const SPECIAL_VALUES = new Map([
  [-2, NaN],
  [-3, -Infinity],
  [-4, -0],
  [-5, null],
  [-6, Infinity],
]);

/**
 * Decodes the route data the site's React Router server sends, in its `.data` responses and
 * embedded in each page. The text is a flat JSON array: element 0 is the root value, an object maps
 * `_<index of the key>` to the index of the value, an array lists indexes, and a negative index
 * stands for a value JSON cannot hold.
 */
export function decodeRouteData(text) {
  const values = JSON.parse(text.split('\n', 1)[0]);
  if (!Array.isArray(values)) throw new Error('Unexpected route data');
  const decoded = new Map();
  function decode(index) {
    if (index < 0) return SPECIAL_VALUES.get(index);
    if (decoded.has(index)) return decoded.get(index);
    const value = values[index];
    if (!value || typeof value !== 'object') return value;
    if (Array.isArray(value)) {
      // A leading string tags a rich value, such as `["U", "https://…"]` for a URL.
      if (typeof value[0] === 'string') return typeof value[1] === 'string' ? value[1] : undefined;
      const list = [];
      decoded.set(index, list);
      for (const item of value) list.push(decode(item));
      return list;
    }
    const record = {};
    decoded.set(index, record);
    for (const [key, item] of Object.entries(value)) record[values[Number(key.slice(1))]] = decode(item);
    return record;
  }
  return decode(0);
}

/** Returns the route data a page streams to its own router, or null when no script holds any. */
export function embeddedRouteData(scripts) {
  for (const script of scripts) {
    const text = script.textContent || '';
    const call = /\bstreamController\.enqueue\(/.exec(text);
    if (!call) continue;
    try {
      return decodeRouteData(JSON.parse(text.slice(call.index + call[0].length, text.lastIndexOf(')'))));
    } catch {}
  }
  return null;
}
