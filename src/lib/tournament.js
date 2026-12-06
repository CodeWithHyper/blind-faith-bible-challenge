// Single-elimination bracket logic. Pure functions: every change returns a new bracket.

export const STAGE_NAMES = {
  elimination: 'Elimination',
  semifinal: 'Semifinals',
  final: 'Finals',
};

function nextPowerOfTwo(n) {
  let p = 2;
  while (p < n) p *= 2;
  return p;
}

function bitReverse(value, bits) {
  let out = 0;
  for (let i = 0; i < bits; i++) {
    out = (out << 1) | ((value >> i) & 1);
  }
  return out;
}

/**
 * Splits an ordered list of team ids into first-round pairs.
 * Byes go to (P - N) matches spread evenly through the bracket using
 * bit-reversed positions, so they alternate between halves and quarters
 * instead of clustering on one side. Nobody ever gets two byes.
 * Returns [[teamA, teamB|null], ...].
 */
export function planFirstRound(order) {
  const n = order.length;
  if (n < 2) return [];
  const size = nextPowerOfTwo(n);
  const matchCount = size / 2;
  const byes = size - n;
  const bits = Math.log2(matchCount);
  const spread = Array.from({ length: matchCount }, (_, i) => bitReverse(i, bits));
  const byeMatches = new Set(spread.slice(0, byes));

  const pairs = [];
  let k = 0;
  for (let m = 0; m < matchCount; m++) {
    if (byeMatches.has(m)) pairs.push([order[k++], null]);
    else pairs.push([order[k++], order[k++]]);
  }
  return pairs;
}

export function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const emptyResult = () => ({ winner: null, scores: { a: 0, b: 0 }, history: [], completedAt: null });

export function createBracket(order) {
  const pairs = planFirstRound(order);
  if (!pairs.length) throw new Error('At least two teams are needed to build a bracket.');
  const firstRoundCount = pairs.length;
  const rounds = Math.log2(firstRoundCount) + 1;

  const matches = [];
  for (let r = 0; r < rounds; r++) {
    const count = firstRoundCount / 2 ** r;
    for (let i = 0; i < count; i++) {
      matches.push({ id: `r${r}m${i}`, round: r, index: i, a: null, b: null, bye: false, ...emptyResult() });
    }
  }

  const bracket = { rounds, matches, championId: null, createdAt: Date.now() };
  pairs.forEach(([a, b], i) => {
    const m = bracket.matches[i];
    m.a = a;
    m.b = b;
    if (a && !b) {
      m.bye = true;
      m.winner = a;
      m.completedAt = Date.now();
      advance(bracket, m);
    }
  });
  return bracket;
}

function clone(bracket) {
  return {
    ...bracket,
    matches: bracket.matches.map((m) => ({ ...m, scores: { ...m.scores }, history: [...(m.history ?? [])] })),
  };
}

export function getMatch(bracket, id) {
  return bracket?.matches.find((m) => m.id === id) ?? null;
}

export function nextMatchOf(bracket, match) {
  if (!bracket || !match || match.round >= bracket.rounds - 1) return null;
  return getMatch(bracket, `r${match.round + 1}m${Math.floor(match.index / 2)}`);
}

const slotOf = (match) => (match.index % 2 === 0 ? 'a' : 'b');

function advance(bracket, match) {
  const next = nextMatchOf(bracket, match);
  if (!next) {
    bracket.championId = match.winner;
    return;
  }
  next[slotOf(match)] = match.winner;
}

// Removes a match's winner from every later match it reached, clearing those results.
function retract(bracket, match) {
  const next = nextMatchOf(bracket, match);
  if (!next) {
    bracket.championId = null;
    return;
  }
  if (next.winner) retract(bracket, next);
  Object.assign(next, emptyResult());
  next[slotOf(match)] = null;
}

/** Matches whose recorded results would be wiped if this match's result changed. */
export function downstreamResults(bracket, matchId) {
  const affected = [];
  let m = getMatch(bracket, matchId);
  while ((m = nextMatchOf(bracket, m))) {
    if (m.winner || m.history?.length || m.scores.a || m.scores.b) affected.push(m);
    else break;
  }
  return affected;
}

/** Records (or corrects) the winner of a match and advances them. */
export function recordWinner(bracket, matchId, teamId, extra = {}) {
  const b = clone(bracket);
  const m = getMatch(b, matchId);
  if (!m) throw new Error('Match not found.');
  if (teamId !== m.a && teamId !== m.b) throw new Error('That team is not in this match.');
  if (m.winner) retract(b, m);
  m.winner = teamId;
  m.completedAt = Date.now();
  if (extra.scores) m.scores = { ...extra.scores };
  if (extra.history) m.history = [...extra.history];
  advance(b, m);
  return b;
}

/** Clears a match result (and everything that followed from it) so it can be replayed. */
export function reopenMatch(bracket, matchId) {
  const b = clone(bracket);
  const m = getMatch(b, matchId);
  if (!m || m.bye) return bracket;
  if (m.winner) retract(b, m);
  Object.assign(m, emptyResult());
  return b;
}

/** Updates in-progress finals scores without finishing the match. */
export function setScores(bracket, matchId, scores, history) {
  const b = clone(bracket);
  const m = getMatch(b, matchId);
  if (!m) return bracket;
  m.scores = { ...scores };
  if (history) m.history = [...history];
  return b;
}

export function stageOfRound(totalRounds, round) {
  if (round === totalRounds - 1) return 'final';
  if (round === totalRounds - 2) return 'semifinal';
  return 'elimination';
}

export function matchStage(bracket, match) {
  return match ? stageOfRound(bracket.rounds, match.round) : null;
}

export function roundLabel(totalRounds, round) {
  const fromEnd = totalRounds - 1 - round;
  if (fromEnd === 0) return 'Finals';
  if (fromEnd === 1) return 'Semifinals';
  if (fromEnd === 2) return 'Quarterfinals';
  return `Elimination Round ${round + 1}`;
}

export const isPlayable = (m) => Boolean(m && m.a && m.b && !m.winner);

export function playableMatches(bracket) {
  if (!bracket) return [];
  return bracket.matches.filter(isPlayable).sort((x, y) => x.round - y.round || x.index - y.index);
}

export function nextPlayableMatch(bracket, excludeId) {
  return playableMatches(bracket).find((m) => m.id !== excludeId) ?? null;
}

/** Sequential match numbers for display, skipping byes. */
export function matchNumbers(bracket) {
  const map = {};
  if (!bracket) return map;
  let n = 1;
  [...bracket.matches]
    .sort((x, y) => x.round - y.round || x.index - y.index)
    .forEach((m) => {
      if (!m.bye) map[m.id] = n++;
    });
  return map;
}

export const loserOf = (m) => (m?.winner ? (m.winner === m.a ? m.b : m.a) : null);

export function eliminatedTeams(bracket) {
  const out = new Set();
  bracket?.matches.forEach((m) => {
    const l = loserOf(m);
    if (l) out.add(l);
  });
  return out;
}

export function teamStatus(bracket, teamId) {
  if (!bracket) return 'registered';
  if (bracket.championId === teamId) return 'champion';
  if (eliminatedTeams(bracket).has(teamId)) return 'eliminated';
  return 'active';
}

export function bracketTeamIds(bracket) {
  if (!bracket) return [];
  return bracket.matches.filter((m) => m.round === 0).flatMap((m) => [m.a, m.b]).filter(Boolean);
}

export function tournamentStats(bracket, teams) {
  if (!bracket) {
    return { total: teams.length, remaining: teams.length, completed: 0, totalMatches: Math.max(0, teams.length - 1), stage: 'Registration', currentRound: null };
  }
  const ids = bracketTeamIds(bracket);
  const real = bracket.matches.filter((m) => !m.bye);
  const completed = real.filter((m) => m.winner).length;
  const remaining = ids.length - eliminatedTeams(bracket).size;
  const open = real.filter((m) => !m.winner).sort((x, y) => x.round - y.round);
  const currentRound = open.length ? open[0].round : null;
  return {
    total: ids.length,
    remaining,
    completed,
    totalMatches: real.length,
    stage: bracket.championId ? 'Complete' : roundLabel(bracket.rounds, currentRound ?? bracket.rounds - 1),
    currentRound,
  };
}
