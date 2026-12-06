// Default scripture bank, New International Version (NIV, 2011 text).
// Every entry starts as unverified: the host should check each one against the
// physical Bibles the teams will use, then mark it verified in the Scripture Bank.

export const NIV = 'NIV';

/** Biblica's required notice for quoting the NIV (up to 500 verses, non-commercial). */
export const NIV_NOTICE =
  'Scripture quotations taken from The Holy Bible, New International Version® NIV®. Copyright © 1973, 1978, 1984, 2011 by Biblica, Inc.™ Used by permission. All rights reserved worldwide.';

const ENTRIES = [
  // Elimination: familiar references
  ['John', 3, 16, 'For God so loved the world that he gave his one and only Son, that whoever believes in him shall not perish but have eternal life.', 'easy', 'elimination'],
  ['Genesis', 1, 1, 'In the beginning God created the heavens and the earth.', 'easy', 'elimination'],
  ['Luke', 2, 11, 'Today in the town of David a Savior has been born to you; he is the Messiah, the Lord.', 'easy', 'elimination'],
  ['Matthew', 1, 23, '“The virgin will conceive and give birth to a son, and they will call him Immanuel” (which means “God with us”).', 'easy', 'elimination'],
  ['Romans', 8, 28, 'And we know that in all things God works for the good of those who love him, who have been called according to his purpose.', 'easy', 'elimination'],
  ['Psalms', 23, 1, 'The LORD is my shepherd, I lack nothing.', 'easy', 'elimination'],

  // Intermediate
  ['Acts', 20, 38, 'What grieved them most was his statement that they would never see his face again. Then they accompanied him to the ship.', 'intermediate', 'elimination'],
  ['Jonah', 4, 9, 'But God said to Jonah, “Is it right for you to be angry about the plant?” “It is,” he said. “And I’m so angry I wish I were dead.”', 'intermediate', 'elimination'],
  ['Micah', 5, 2, '“But you, Bethlehem Ephrathah, though you are small among the clans of Judah, out of you will come for me one who will be ruler over Israel, whose origins are from of old, from ancient times.”', 'intermediate', 'elimination'],
  ['Isaiah', 9, 6, 'For to us a child is born, to us a son is given, and the government will be on his shoulders. And he will be called Wonderful Counselor, Mighty God, Everlasting Father, Prince of Peace.', 'intermediate', 'elimination'],
  ['Hebrews', 11, 1, 'Now faith is confidence in what we hope for and assurance about what we do not see.', 'intermediate', 'elimination'],
  ['James', 1, 22, 'Do not merely listen to the word, and so deceive yourselves. Do what it says.', 'intermediate', 'elimination'],

  // Difficult: semifinals
  ['Haggai', 1, 4, '“Is it a time for you yourselves to be living in your paneled houses, while this house remains a ruin?”', 'difficult', 'semifinal'],
  ['Obadiah', 1, 15, '“The day of the LORD is near for all nations. As you have done, it will be done to you; your deeds will return upon your own head.', 'difficult', 'semifinal'],
  ['Nahum', 1, 7, 'The LORD is good, a refuge in times of trouble. He cares for those who trust in him,', 'difficult', 'semifinal'],
  ['Zephaniah', 3, 17, 'The LORD your God is with you, the Mighty Warrior who saves. He will take great delight in you; in his love he will no longer rebuke you, but will rejoice over you with singing.”', 'difficult', 'semifinal'],
  ['Habakkuk', 3, 18, 'yet I will rejoice in the LORD, I will be joyful in God my Savior.', 'difficult', 'semifinal'],
  ['Philemon', 1, 6, 'I pray that your partnership with us in the faith may be effective in deepening your understanding of every good thing we share for the sake of Christ.', 'difficult', 'semifinal'],

  // Finals: reverse challenge (verse read aloud, reference hidden)
  ['John', 11, 35, 'Jesus wept.', 'easy', 'final'],
  ['2 Corinthians', 5, 7, 'For we live by faith, not by sight.', 'easy', 'final'],
  ['1 Thessalonians', 5, 17, 'pray continually,', 'easy', 'final'],
  ['Proverbs', 27, 17, 'As iron sharpens iron, so one person sharpens another.', 'intermediate', 'final'],
  ['1 Corinthians', 16, 14, 'Do everything in love.', 'intermediate', 'final'],
];

const idOf = (book, chapter, verse) => `default-${book.toLowerCase().replace(/\s+/g, '-')}-${chapter}-${verse}`;

export function createDefaultScriptures() {
  return ENTRIES.map(([book, chapter, verse, text, difficulty, stage]) => ({
    id: idOf(book, chapter, verse),
    book,
    chapter,
    verse,
    text,
    translation: NIV,
    difficulty,
    stage,
    hint: '',
    used: false,
    verified: false,
  }));
}

const NIV_TEXT = new Map(ENTRIES.map(([book, chapter, verse, text]) => [idOf(book, chapter, verse), text]));

/**
 * Earlier versions shipped these same references in the KJV. Saved banks keep their own
 * scriptures, so default references still marked KJV switch to the NIV wording and become
 * unverified again, since the wording changed. Scriptures the host added are left alone.
 */
export function upgradeDefaultsToNiv(scriptures) {
  let changed = false;
  const next = scriptures.map((s) => {
    const text = NIV_TEXT.get(s.id);
    if (!text || s.translation !== 'KJV') return s;
    changed = true;
    return { ...s, text, translation: NIV, verified: false };
  });
  return changed ? next : scriptures;
}
