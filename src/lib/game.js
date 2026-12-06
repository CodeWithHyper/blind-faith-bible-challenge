// Game state: shape, defaults and every state transition the host can trigger.
// Each action is a pure function (state, ...args) => newState.

import { createDefaultScriptures, upgradeDefaultsToNiv } from './defaultScriptures.js';
import {
  createBracket,
  getMatch,
  matchStage,
  nextPlayableMatch,
  recordWinner,
  reopenMatch,
  setScores,
  shuffle,
  downstreamResults,
} from './tournament.js';
import { addTime, createTimer, expireTimer, pauseTimer, startTimer, isExpired } from './timer.js';

export const STATE_VERSION = 1;

export function defaultSettings() {
  return {
    eventName: 'Blind Faith',
    timerSeconds: 120,
    hintSeconds: 30,
    sound: true,
    warnings: true,
    finalsTarget: 2,
    theme: 'night', // 'night' (midnight green) or 'snow' (light)
    snowfall: true,
    music: false,
    stageDifficulty: {
      elimination: ['easy', 'intermediate'],
      semifinal: ['intermediate', 'difficult'],
      final: ['easy', 'intermediate', 'difficult'],
    },
  };
}

export function defaultArena() {
  return {
    matchId: null,
    round: 1,
    scriptureId: null,
    live: false, // the scripture is visible on the presentation screen
    hintShown: false,
    referenceShown: false, // finals only: the host has revealed the answer
    phase: 'idle', // idle | ready | live | roundResult | matchResult | champion
    lastWinner: null,
    screen: null, // 'rules' | 'rules-final' while the rules are shown on the projector
  };
}

export function createInitialState() {
  const settings = defaultSettings();
  return {
    version: STATE_VERSION,
    settings,
    teams: [],
    drawOrder: [],
    bracket: null,
    roles: {},
    arena: defaultArena(),
    timer: createTimer(settings.timerSeconds),
    scriptures: createDefaultScriptures(),
  };
}

/** Fills in anything missing from a stored or imported state. */
export function hydrateState(raw) {
  const base = createInitialState();
  if (!raw || typeof raw !== 'object') return base;
  const settings = { ...base.settings, ...(raw.settings ?? {}) };
  settings.stageDifficulty = { ...base.settings.stageDifficulty, ...(raw.settings?.stageDifficulty ?? {}) };
  // Earlier versions used this as the default name; the tagline now has its own line.
  if (settings.eventName === 'Blind Faith — Bible Challenge') settings.eventName = 'Blind Faith';
  // Earlier versions saved 'light' or 'dark'; both move to the Christmas night theme.
  if (settings.theme !== 'snow') settings.theme = 'night';
  return {
    ...base,
    ...raw,
    version: STATE_VERSION,
    settings,
    teams: Array.isArray(raw.teams) ? raw.teams : [],
    drawOrder: Array.isArray(raw.drawOrder) ? raw.drawOrder : [],
    roles: raw.roles ?? {},
    arena: { ...defaultArena(), ...(raw.arena ?? {}) },
    timer: raw.timer ?? base.timer,
    scriptures: Array.isArray(raw.scriptures) ? upgradeDefaultsToNiv(raw.scriptures) : base.scriptures,
  };
}

// ---------- selectors ----------

export const teamById = (state, id) => state.teams.find((t) => t.id === id) ?? null;
export const arenaMatch = (state) => getMatch(state.bracket, state.arena.matchId);
export const arenaStage = (state) => {
  const m = arenaMatch(state);
  return m ? matchStage(state.bracket, m) : null;
};
export const arenaScripture = (state) => state.scriptures.find((s) => s.id === state.arena.scriptureId) ?? null;

/** { turner, guide } player names for a team, using the stored role assignment. */
export function rolesOf(state, team) {
  if (!team) return { turner: '', guide: '' };
  const turnerIdx = state.roles[team.id] ?? 0;
  const players = [team.p1, team.p2];
  return { turner: players[turnerIdx], guide: players[1 - turnerIdx] };
}

/** True once the final match has both teams, which unlocks the finals rules for the projector. */
export function finalsReached(state) {
  const b = state.bracket;
  if (!b) return false;
  const final = getMatch(b, `r${b.rounds - 1}m0`);
  return Boolean(final?.a && final?.b);
}

// ---------- teams ----------

const teamId = () => `t-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

export function addTeam(state, team) {
  if (state.bracket) return state;
  const id = teamId();
  return {
    ...state,
    teams: [...state.teams, { id, name: team.name.trim(), p1: team.p1.trim(), p2: team.p2.trim() }],
    drawOrder: [...state.drawOrder, id],
  };
}

export function updateTeam(state, id, patch) {
  return {
    ...state,
    teams: state.teams.map((t) =>
      t.id === id
        ? { ...t, name: patch.name?.trim() ?? t.name, p1: patch.p1?.trim() ?? t.p1, p2: patch.p2?.trim() ?? t.p2 }
        : t,
    ),
  };
}

export function removeTeam(state, id) {
  if (state.bracket) return state;
  const roles = { ...state.roles };
  delete roles[id];
  return {
    ...state,
    teams: state.teams.filter((t) => t.id !== id),
    drawOrder: state.drawOrder.filter((x) => x !== id),
    roles,
  };
}

/** Draw order always contains exactly the registered teams. */
export function normalizedDrawOrder(state) {
  const ids = new Set(state.teams.map((t) => t.id));
  const order = state.drawOrder.filter((id) => ids.has(id));
  state.teams.forEach((t) => {
    if (!order.includes(t.id)) order.push(t.id);
  });
  return order;
}

export const setDrawOrder = (state, order) => (state.bracket ? state : { ...state, drawOrder: order });
export const randomizeDraw = (state) => setDrawOrder(state, shuffle(normalizedDrawOrder(state)));

// ---------- tournament lifecycle ----------

const freshTimer = (state) => createTimer(state.settings.timerSeconds);

export function startTournament(state) {
  const order = normalizedDrawOrder(state);
  const bracket = createBracket(order);
  const roles = { ...state.roles };
  order.forEach((id) => {
    if (roles[id] === undefined) roles[id] = 0;
  });
  return { ...state, drawOrder: order, bracket, roles, arena: defaultArena(), timer: freshTimer(state) };
}

/** Back to registration, keeping teams. */
export function resetBracket(state) {
  return { ...state, bracket: null, arena: defaultArena(), timer: freshTimer(state) };
}

/** Clears teams, bracket and scripture history; keeps the scripture bank and settings. */
export function resetTournament(state) {
  return {
    ...state,
    teams: [],
    drawOrder: [],
    bracket: null,
    roles: {},
    arena: defaultArena(),
    timer: freshTimer(state),
    scriptures: state.scriptures.map((s) => ({ ...s, used: false })),
  };
}

// ---------- arena ----------

export function loadMatch(state, matchId) {
  const m = getMatch(state.bracket, matchId);
  if (!m) return state;
  const done = Boolean(m.winner);
  const isFinal = matchStage(state.bracket, m) === 'final';
  let phase = 'ready';
  if (done) phase = isFinal ? 'champion' : 'matchResult';
  return {
    ...state,
    arena: {
      ...defaultArena(),
      matchId,
      round: (m.history?.length ?? 0) + (done ? 0 : 1) || 1,
      phase,
      lastWinner: m.winner,
    },
    timer: freshTimer(state),
  };
}

export function loadNextMatch(state) {
  const next = nextPlayableMatch(state.bracket, state.arena.matchId);
  if (!next) return state;
  return loadMatch(state, next.id);
}

export function closeArena(state) {
  return { ...state, arena: { ...defaultArena(), screen: state.arena.screen }, timer: freshTimer(state) };
}

/** Puts a scripture in play (not yet shown on the projector) and marks it used. */
export function assignScripture(state, scriptureId) {
  if (!state.arena.matchId) return state;
  return {
    ...state,
    scriptures: state.scriptures.map((s) => (s.id === scriptureId ? { ...s, used: true } : s)),
    arena: { ...state.arena, scriptureId, live: false, hintShown: false, referenceShown: false, phase: 'ready' },
    timer: freshTimer(state),
  };
}

export function timerStart(state) {
  const timer = startTimer(state.timer);
  const a = state.arena;
  const goLive = a.scriptureId && (a.phase === 'ready' || a.phase === 'live');
  return {
    ...state,
    timer,
    arena: goLive ? { ...a, live: true, phase: 'live', screen: null } : a,
  };
}

export const timerPause = (state) => ({ ...state, timer: pauseTimer(state.timer) });
export const timerReset = (state) => ({ ...state, timer: freshTimer(state) });
export const timerAdd = (state, seconds) => ({ ...state, timer: addTime(state.timer, seconds) });
export const timerExpire = (state) => (state.timer.expired ? state : { ...state, timer: expireTimer(state.timer) });

/** Shows the hint and adds the hint extension; restarts the clock if time had run out. */
export function revealHint(state) {
  let timer = state.timer;
  const ext = state.settings.hintSeconds;
  if (ext > 0) {
    const wasOut = isExpired(timer);
    timer = addTime(wasOut ? expireTimer(timer) : timer, ext);
    if (wasOut && state.arena.live) timer = startTimer(timer);
  }
  return { ...state, timer, arena: { ...state.arena, hintShown: true } };
}

export const setReferenceShown = (state, shown) => ({ ...state, arena: { ...state.arena, referenceShown: shown } });

/**
 * Declares the winner of the current round. Preliminary matches end immediately;
 * finals add a point and end when a team reaches the target score.
 */
export function declareWinner(state, winnerId) {
  const m = arenaMatch(state);
  if (!m || m.winner || (winnerId !== m.a && winnerId !== m.b)) return state;
  const stage = matchStage(state.bracket, m);
  const timer = pauseTimer(state.timer);
  const entry = { round: state.arena.round, winner: winnerId, scriptureId: state.arena.scriptureId };
  const history = [...(m.history ?? []), entry];

  if (stage === 'final') {
    const slot = winnerId === m.a ? 'a' : 'b';
    const scores = { ...m.scores, [slot]: (m.scores[slot] ?? 0) + 1 };
    const done = scores[slot] >= state.settings.finalsTarget;
    const bracket = done
      ? recordWinner(state.bracket, m.id, winnerId, { scores, history })
      : setScores(state.bracket, m.id, scores, history);
    return {
      ...state,
      bracket,
      timer,
      arena: { ...state.arena, live: false, phase: done ? 'champion' : 'roundResult', lastWinner: winnerId },
    };
  }

  return {
    ...state,
    bracket: recordWinner(state.bracket, m.id, winnerId, { history }),
    timer,
    arena: { ...state.arena, live: false, phase: 'matchResult', lastWinner: winnerId },
  };
}

function swapRoles(roles, ids) {
  const next = { ...roles };
  ids.forEach((id) => {
    if (id) next[id] = 1 - (next[id] ?? 0);
  });
  return next;
}

export function switchRoles(state, ids) {
  return { ...state, roles: swapRoles(state.roles, ids) };
}

/** Starts another round in the same match. In the finals, players swap roles. */
export function nextRound(state) {
  const m = arenaMatch(state);
  if (!m || m.winner) return state;
  const isFinal = matchStage(state.bracket, m) === 'final';
  return {
    ...state,
    roles: isFinal && state.arena.phase === 'roundResult' ? swapRoles(state.roles, [m.a, m.b]) : state.roles,
    arena: {
      ...state.arena,
      round: state.arena.round + 1,
      scriptureId: null,
      live: false,
      hintShown: false,
      referenceShown: false,
      phase: 'ready',
      lastWinner: null,
    },
    timer: freshTimer(state),
  };
}

/** Manual finals score correction for the match in the arena (cannot finish the match). */
export function adjustScore(state, slot, delta) {
  const m = arenaMatch(state);
  if (!m || m.winner) return state;
  const max = state.settings.finalsTarget - 1;
  const value = Math.min(max, Math.max(0, (m.scores[slot] ?? 0) + delta));
  return { ...state, bracket: setScores(state.bracket, m.id, { ...m.scores, [slot]: value }) };
}

/**
 * Corrects a recorded result. winnerId = null reopens the match for replay.
 * Later results that depended on it are cleared by the bracket logic.
 */
export function correctResult(state, matchId, winnerId) {
  const m = getMatch(state.bracket, matchId);
  if (!m || m.bye) return state;
  const cleared = new Set(downstreamResults(state.bracket, matchId).map((x) => x.id));
  const nextOf = getMatch(state.bracket, `r${m.round + 1}m${Math.floor(m.index / 2)}`);
  if (nextOf) cleared.add(nextOf.id);

  let bracket;
  if (!winnerId) {
    bracket = reopenMatch(state.bracket, matchId);
  } else {
    const isFinal = matchStage(state.bracket, m) === 'final';
    let extra = {};
    if (isFinal) {
      // The points were credited to the wrong team: swap them, making sure the new winner has the target.
      const target = state.settings.finalsTarget;
      const swapped = winnerId === m.winner ? m.scores : { a: m.scores.b, b: m.scores.a };
      const slot = winnerId === m.a ? 'a' : 'b';
      const other = slot === 'a' ? 'b' : 'a';
      extra.scores = { [slot]: Math.max(target, swapped[slot]), [other]: Math.min(target - 1, swapped[other]) };
      extra.history = (m.history ?? []).map((h) => ({ ...h, winner: h.winner === m.winner ? winnerId : h.winner === winnerId ? m.winner : h.winner }));
    }
    bracket = recordWinner(state.bracket, matchId, winnerId, extra);
  }

  let next = { ...state, bracket };
  const a = state.arena;
  if (a.matchId === matchId) {
    next = loadMatch(next, matchId);
  } else if (a.matchId && cleared.has(a.matchId)) {
    // The match in the arena lost a team or its result: start it over (or close it).
    const am = getMatch(bracket, a.matchId);
    next = am?.a && am?.b ? loadMatch(next, a.matchId) : closeArena(next);
  }
  return next;
}

export const setScreen = (state, screen) => ({ ...state, arena: { ...state.arena, screen } });

// ---------- settings ----------

export function updateSettings(state, patch) {
  const settings = { ...state.settings, ...patch };
  let timer = state.timer;
  const t = state.timer;
  const untouched = !t.running && !t.expired && t.remainingMs === t.durationMs;
  if (patch.timerSeconds && untouched) timer = createTimer(settings.timerSeconds);
  return { ...state, settings, timer };
}

// ---------- scripture bank ----------

export const addScripture = (state, s) => ({ ...state, scriptures: [...state.scriptures, s] });
export const updateScripture = (state, s) => ({
  ...state,
  scriptures: state.scriptures.map((x) => (x.id === s.id ? { ...x, ...s } : x)),
});
export function deleteScripture(state, id) {
  const inArena = state.arena.scriptureId === id;
  return {
    ...state,
    scriptures: state.scriptures.filter((s) => s.id !== id),
    arena: inArena ? { ...state.arena, scriptureId: null, live: false, phase: state.arena.matchId ? 'ready' : 'idle' } : state.arena,
  };
}
export const setUsed = (state, id, used) => ({
  ...state,
  scriptures: state.scriptures.map((s) => (s.id === id ? { ...s, used } : s)),
});
export const resetUsedScriptures = (state) => ({
  ...state,
  scriptures: state.scriptures.map((s) => ({ ...s, used: false })),
});
export const replaceScriptures = (state, scriptures) => ({ ...state, scriptures });
