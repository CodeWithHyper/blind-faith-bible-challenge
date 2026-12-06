import { canonicalBookName, findBook, bookOrder, formatReference } from './books.js';

export const DIFFICULTIES = [
  { value: 'easy', label: 'Easy' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'difficult', label: 'Difficult' },
];

export const SCRIPTURE_STAGES = [
  { value: 'elimination', label: 'Elimination' },
  { value: 'semifinal', label: 'Semifinals' },
  { value: 'final', label: 'Finals' },
  { value: 'any', label: 'Any stage' },
];

export const labelOf = (list, value) => list.find((x) => x.value === value)?.label ?? value;

export const refKey = (s) => `${canonicalBookName(s.book).toLowerCase()}|${Number(s.chapter)}|${Number(s.verse)}`;

export function findDuplicate(list, candidate, ignoreId) {
  const key = refKey(candidate);
  return list.find((s) => s.id !== ignoreId && refKey(s) === key) ?? null;
}

export const newId = () => `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

/** Validates and cleans a scripture-like object. Returns { value } or { error }. */
export function normalizeScripture(raw, defaults = {}) {
  if (!raw || typeof raw !== 'object') return { error: 'Not an object.' };
  const book = canonicalBookName(raw.book);
  const chapter = Number.parseInt(raw.chapter, 10);
  const verse = Number.parseInt(raw.verse, 10);
  if (!book) return { error: 'Book is required.' };
  if (!findBook(book)) return { error: `"${book}" is not a recognised book of the Bible.` };
  if (!Number.isInteger(chapter) || chapter < 1) return { error: 'Chapter must be a whole number of 1 or more.' };
  if (!Number.isInteger(verse) || verse < 1) return { error: 'Verse must be a whole number of 1 or more.' };
  const difficulty = DIFFICULTIES.some((d) => d.value === raw.difficulty) ? raw.difficulty : defaults.difficulty ?? 'easy';
  const stage = SCRIPTURE_STAGES.some((d) => d.value === raw.stage) ? raw.stage : defaults.stage ?? 'any';
  return {
    value: {
      id: typeof raw.id === 'string' && raw.id ? raw.id : newId(),
      book,
      chapter,
      verse,
      text: String(raw.text ?? '').trim(),
      translation: String(raw.translation ?? defaults.translation ?? 'NIV').trim() || 'NIV',
      difficulty,
      stage,
      hint: String(raw.hint ?? '').trim(),
      used: Boolean(raw.used),
      verified: Boolean(raw.verified),
    },
  };
}

export function sortScriptures(list) {
  return [...list].sort(
    (x, y) => bookOrder(x.book) - bookOrder(y.book) || x.chapter - y.chapter || x.verse - y.verse,
  );
}

export function matchesSearch(s, query) {
  if (!query) return true;
  const q = query.trim().toLowerCase();
  return (
    formatReference(s).toLowerCase().includes(q) ||
    `${s.book} ${s.chapter}:${s.verse}`.toLowerCase().includes(q) ||
    s.text.toLowerCase().includes(q)
  );
}

function stageFits(s, stage) {
  return s.stage === stage || s.stage === 'any';
}

/**
 * Picks a random unused scripture for a stage. Prefers entries assigned to the stage
 * with an allowed difficulty; falls back to any unused entry for the stage.
 */
export function pickRandomScripture(list, stage, allowedDifficulties, excludeId) {
  const unused = list.filter((s) => !s.used && s.id !== excludeId);
  const strict = unused.filter((s) => stageFits(s, stage) && allowedDifficulties.includes(s.difficulty));
  const pool = strict.length ? strict : unused.filter((s) => stageFits(s, stage));
  if (!pool.length) return { scripture: null, relaxed: false };
  return { scripture: pool[Math.floor(Math.random() * pool.length)], relaxed: !strict.length };
}

export function countAvailable(list, stage, allowedDifficulties) {
  return list.filter((s) => !s.used && stageFits(s, stage) && allowedDifficulties.includes(s.difficulty)).length;
}

/** Merges imported JSON into the bank, skipping duplicates and invalid rows. */
export function mergeImport(existing, data) {
  const rows = Array.isArray(data) ? data : Array.isArray(data?.scriptures) ? data.scriptures : null;
  if (!rows) throw new Error('Expected a JSON array of scriptures, or an object with a "scriptures" array.');
  const list = [...existing];
  const ids = new Set(list.map((s) => s.id));
  let added = 0;
  let duplicates = 0;
  const invalid = [];
  rows.forEach((row, i) => {
    const { value, error } = normalizeScripture(row);
    if (error) {
      invalid.push(`Row ${i + 1}: ${error}`);
      return;
    }
    if (findDuplicate(list, value)) {
      duplicates++;
      return;
    }
    if (ids.has(value.id)) value.id = newId();
    ids.add(value.id);
    list.push(value);
    added++;
  });
  return { list, added, duplicates, invalid };
}

export function exportScriptures(list) {
  return JSON.stringify(
    { app: 'blind-faith', kind: 'scriptures', exportedAt: new Date().toISOString(), scriptures: sortScriptures(list) },
    null,
    2,
  );
}
