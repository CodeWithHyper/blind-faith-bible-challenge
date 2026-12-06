// Countdown timer stored as plain data. While running, only the end timestamp
// is stored, so the remaining time stays exact even if a tab sleeps or reloads.

export function createTimer(seconds) {
  const ms = Math.max(1, Math.round(seconds)) * 1000;
  return { durationMs: ms, remainingMs: ms, running: false, endsAt: null, expired: false };
}

export function remainingMs(timer, now = Date.now()) {
  if (!timer) return 0;
  if (timer.running) return Math.max(0, timer.endsAt - now);
  return Math.max(0, timer.remainingMs);
}

export function hasStarted(timer) {
  return timer.running || timer.expired || timer.remainingMs !== timer.durationMs;
}

export function startTimer(timer, now = Date.now()) {
  if (timer.running || timer.remainingMs <= 0) return timer;
  return { ...timer, running: true, endsAt: now + timer.remainingMs, expired: false };
}

export function pauseTimer(timer, now = Date.now()) {
  if (!timer.running) return timer;
  return { ...timer, running: false, endsAt: null, remainingMs: remainingMs(timer, now) };
}

export function resetTimer(timer, seconds) {
  return createTimer(seconds ?? timer.durationMs / 1000);
}

/** Adds time; a running timer keeps running, a stopped one stays stopped. */
export function addTime(timer, seconds, now = Date.now()) {
  const ms = seconds * 1000;
  if (timer.running) {
    const endsAt = timer.endsAt + ms;
    return { ...timer, endsAt, durationMs: Math.max(timer.durationMs, endsAt - now) };
  }
  const left = remainingMs(timer, now) + ms;
  return { ...timer, remainingMs: left, expired: false, durationMs: Math.max(timer.durationMs, left) };
}

export function expireTimer(timer) {
  return { ...timer, running: false, endsAt: null, remainingMs: 0, expired: true };
}

/** True when the clock has hit zero, whether or not the host window has recorded it yet. */
export function isExpired(timer, now = Date.now()) {
  return timer.expired || (timer.running && now >= timer.endsAt);
}

export function formatClock(ms) {
  const total = Math.ceil(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function timerTone(ms, expired) {
  if (expired || ms <= 0) return 'expired';
  if (ms <= 10_000) return 'danger';
  if (ms <= 30_000) return 'warning';
  return 'normal';
}
