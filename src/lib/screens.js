import { isExpired } from './timer.js';
import { finalsReached } from './game.js';

export const SCREEN_LABELS = {
  welcome: 'Welcome',
  rules: 'Game rules',
  'rules-final': 'Finals rules',
  waiting: 'Waiting for the next match',
  ready: 'Get ready (scripture hidden)',
  challenge: 'Scripture challenge',
  timeup: "Time's up",
  roundWinner: 'Round winner',
  matchWinner: 'Match winner',
  champion: 'Tournament champion',
};

/** Which screen the presentation window shows for a given state. */
export function presentationScreen(state, now = Date.now()) {
  const { arena, bracket } = state;
  if (arena.screen === 'rules-final' && finalsReached(state)) return 'rules-final';
  if (arena.screen === 'rules' || arena.screen === 'rules-final') return 'rules';
  if (!bracket) return 'welcome';
  if (arena.phase === 'champion' || (bracket.championId && !arena.matchId)) return 'champion';
  if (!arena.matchId) return 'waiting';
  if (arena.phase === 'matchResult') return 'matchWinner';
  if (arena.phase === 'roundResult') return 'roundWinner';
  if (arena.live) return isExpired(state.timer, now) ? 'timeup' : 'challenge';
  return 'ready';
}
