import { useSyncExternalStore } from "react";

// Small localStorage-backed store usable from React (via use()) and plain code.
export function createStore(key, fallback) {
  const listeners = new Set();

  const read = () => {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  };

  let cache = read();

  const subscribe = (listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };

  const get = () => cache;

  const set = (next) => {
    cache = typeof next === "function" ? next(cache) : next;

    try {
      window.localStorage.setItem(key, JSON.stringify(cache));
    } catch (error) {
      console.error(`Could not save "${key}" to local storage:`, error);
    }

    listeners.forEach((listener) => listener());
  };

  const use = () => useSyncExternalStore(subscribe, get);

  return { get, set, use };
}
