import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useStore } from './store.jsx';
import { remainingMs } from './lib/timer.js';
import { timerExpire } from './lib/game.js';
import { sounds } from './lib/sound.js';
import { setMusicPlaying } from './lib/music.js';

/** Re-renders on an interval while active and returns the current time. */
export function useNow(active, interval = 200) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    setNow(Date.now());
    if (!active) return undefined;
    const id = setInterval(() => setNow(Date.now()), interval);
    return () => clearInterval(id);
  }, [active, interval]);
  return now;
}

/** Live remaining milliseconds for the shared timer. */
export function useRemaining() {
  const { state } = useStore();
  const now = useNow(state.timer.running);
  return remainingMs(state.timer, now);
}

/**
 * Runs in the host window only: plays warning sounds and records expiry.
 * Thresholds are detected by comparing against the previous reading, so a
 * throttled background tab still catches them and a reload doesn't replay them.
 */
export function useTimerEngine() {
  const { state, update } = useStore();
  const { timer, settings } = state;
  const prev = useRef(remainingMs(timer));

  useEffect(() => {
    if (!timer.running) {
      prev.current = remainingMs(timer);
      return undefined;
    }
    const check = () => {
      const left = remainingMs(timer);
      const before = prev.current;
      prev.current = left;
      if (left <= 0) {
        if (before > 0 && settings.sound) sounds.buzzer();
        update(timerExpire);
        return;
      }
      if (!settings.sound || !settings.warnings) return;
      const s = Math.ceil(left / 1000);
      const sBefore = Math.ceil(before / 1000);
      if (s === sBefore) return;
      if (sBefore > 30 && s <= 30 && s > 10) sounds.warning();
      else if (s <= 10 && s < sBefore) sounds.tick();
    };
    check();
    const id = setInterval(check, 100);
    return () => clearInterval(id);
  }, [timer, settings.sound, settings.warnings, update]);
}

/** Keeps the theme class on <html> in step with the setting: midnight by default, or snow. */
export function useTheme(theme) {
  useLayoutEffect(() => {
    const snow = theme === 'snow';
    document.documentElement.classList.toggle('snow', snow);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', snow ? '#f8f5ee' : '#0b231c');
  }, [theme]);
}

/** True when the visitor's system asks for reduced motion. */
export function usePrefersReducedMotion() {
  const query = '(prefers-reduced-motion: reduce)';
  const [reduced, setReduced] = useState(() => typeof window !== 'undefined' && window.matchMedia?.(query).matches);
  useEffect(() => {
    const mq = window.matchMedia?.(query);
    if (!mq) return undefined;
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return reduced;
}

/**
 * Host window only: plays the music-box carol when music is switched on.
 * It rests while the clock runs, so teams can hear the Guide.
 */
export function useMusic() {
  const { state } = useStore();
  const want = state.settings.music && !state.timer.running;
  useEffect(() => {
    setMusicPlaying(want);
  }, [want]);
  useEffect(() => () => setMusicPlaying(false), []);
}

/** Current hash route, e.g. "arena" for #/arena. */
export function useHashRoute() {
  const read = () => window.location.hash.replace(/^#\/?/, '').split('?')[0] || 'dashboard';
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const onHash = () => setRoute(read());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  return route;
}

export function navigate(route) {
  window.location.hash = `/${route}`;
}
