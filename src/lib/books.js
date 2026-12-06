// The 66 books of the Protestant canon, in order, with their traditional section.
const SECTIONS = [
  ['Old Testament', 'the Law', ['Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy']],
  [
    'Old Testament',
    'the History books',
    ['Joshua', 'Judges', 'Ruth', '1 Samuel', '2 Samuel', '1 Kings', '2 Kings', '1 Chronicles', '2 Chronicles', 'Ezra', 'Nehemiah', 'Esther'],
  ],
  ['Old Testament', 'the Poetry and Wisdom books', ['Job', 'Psalms', 'Proverbs', 'Ecclesiastes', 'Song of Solomon']],
  ['Old Testament', 'the Major Prophets', ['Isaiah', 'Jeremiah', 'Lamentations', 'Ezekiel', 'Daniel']],
  [
    'Old Testament',
    'the Minor Prophets',
    ['Hosea', 'Joel', 'Amos', 'Obadiah', 'Jonah', 'Micah', 'Nahum', 'Habakkuk', 'Zephaniah', 'Haggai', 'Zechariah', 'Malachi'],
  ],
  ['New Testament', 'the Gospels', ['Matthew', 'Mark', 'Luke', 'John']],
  ['New Testament', 'the History book', ['Acts']],
  [
    'New Testament',
    "Paul's letters",
    [
      'Romans', '1 Corinthians', '2 Corinthians', 'Galatians', 'Ephesians', 'Philippians', 'Colossians',
      '1 Thessalonians', '2 Thessalonians', '1 Timothy', '2 Timothy', 'Titus', 'Philemon',
    ],
  ],
  ['New Testament', 'the General letters', ['Hebrews', 'James', '1 Peter', '2 Peter', '1 John', '2 John', '3 John', 'Jude']],
  ['New Testament', 'Prophecy', ['Revelation']],
];

export const BOOKS = SECTIONS.flatMap(([testament, section, names]) =>
  names.map((name) => ({ name, testament, section })),
).map((book, i) => ({ ...book, position: i + 1 }));

const ALIASES = {
  psalm: 'Psalms',
  'song of songs': 'Song of Solomon',
  canticles: 'Song of Solomon',
  revelations: 'Revelation',
};

const byKey = new Map(BOOKS.map((b) => [b.name.toLowerCase(), b]));

/** Returns the canonical book record for a loosely typed name, or null. */
export function findBook(name) {
  if (!name) return null;
  const key = String(name).trim().toLowerCase().replace(/\s+/g, ' ').replace(/^(i{1,3})\s/, (m, r) => `${r.length} `);
  if (byKey.has(key)) return byKey.get(key);
  if (ALIASES[key]) return byKey.get(ALIASES[key].toLowerCase());
  return null;
}

export function canonicalBookName(name) {
  return findBook(name)?.name ?? String(name ?? '').trim();
}

/** "Psalms" is cited in the singular: Psalm 23:1. */
export function formatReference(s) {
  if (!s) return '';
  const book = s.book === 'Psalms' ? 'Psalm' : s.book;
  return `${book} ${s.chapter}:${s.verse}`;
}

export function bookOrder(name) {
  return findBook(name)?.position ?? 999;
}

/** A gentle hint that helps a team find the book without naming it. */
export function generateHint(s) {
  const book = findBook(s?.book);
  if (!book) return 'No hint available for this book.';
  return `${book.testament} · in ${book.section} · book ${book.position} of 66`;
}
