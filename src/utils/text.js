export function cleanText(value) {
  const text = String(value || '');
  // Most text is already clean, and rebuilding it costs far more than this test.
  return (/\s\s|[^\S ]/.test(text) ? text.replace(/\s+/g, ' ') : text).trim();
}

export function uniqueText(value) {
  const text = cleanText(value);
  if (!text) return '';
  for (let repetitions = 2; repetitions <= 6; repetitions += 1) {
    const length = text.length / repetitions;
    if (!Number.isInteger(length) || text[0] !== text[length]) continue;
    const chunk = text.slice(0, length);
    if (chunk.repeat(repetitions) === text) return chunk.trim();
  }
  return text;
}

export function dedupeStrings(values) {
  const seen = new Set();
  return values.map(uniqueText).filter((value) => {
    if (!value) return false;
    const key = value.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}
