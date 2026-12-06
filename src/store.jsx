import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { createInitialState, hydrateState } from './lib/game.js';

export const STORAGE_KEY = 'blind-faith:state:v1';

function readStored() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? hydrateState(JSON.parse(raw)) : createInitialState();
  } catch {
    return createInitialState();
  }
}

const StoreContext = createContext(null);

/**
 * Holds the whole game state, saves it to localStorage on every change and
 * picks up changes made in other windows (the presentation view, or a second
 * host window) through the browser's storage event.
 */
export function StoreProvider({ children, readOnly = false }) {
  const [state, setState] = useState(readStored);
  const lastWritten = useRef(null);
  const [saveError, setSaveError] = useState(null);

  useEffect(() => {
    if (readOnly) return;
    const json = JSON.stringify(state);
    if (json === lastWritten.current) return;
    try {
      localStorage.setItem(STORAGE_KEY, json);
      lastWritten.current = json;
      setSaveError(null);
    } catch (err) {
      setSaveError(err?.message || 'Could not save to this browser.');
    }
  }, [state, readOnly]);

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== STORAGE_KEY) return;
      if (e.newValue === null) {
        lastWritten.current = null;
        setState(createInitialState());
        return;
      }
      try {
        lastWritten.current = e.newValue;
        setState(hydrateState(JSON.parse(e.newValue)));
      } catch {
        /* ignore malformed writes */
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  /** update(action, ...args) applies a pure action from lib/game.js. */
  const update = useCallback(
    (action, ...args) => {
      if (readOnly) return;
      setState((prev) => action(prev, ...args));
    },
    [readOnly],
  );

  return <StoreContext.Provider value={{ state, update, saveError }}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
