import { useCallback, useEffect, useState, type DependencyList } from 'react';

export interface Loaded<T> {
  data: T | undefined;
  error: string | null;
  reload: () => void;
}

/** Runs `loader` when `deps` change (or on `reload`) and keeps the last result. */
export function useLoad<T>(loader: () => Promise<T>, deps: DependencyList): Loaded<T> {
  const [data, setData] = useState<T>();
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let isCurrent = true;
    loader().then(
      (result) => {
        if (isCurrent) {
          setData(result);
          setError(null);
        }
      },
      (cause: unknown) => {
        if (isCurrent) {
          setError(cause instanceof Error ? cause.message : String(cause));
        }
      },
    );
    return () => {
      isCurrent = false;
    };
    // The caller's deps decide when the loader runs again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, version]);

  const reload = useCallback(() => setVersion((current) => current + 1), []);
  return { data, error, reload };
}

export function useInterval(callback: () => void, intervalMs: number, isActive: boolean): void {
  useEffect(() => {
    if (!isActive) {
      return;
    }
    const intervalId = window.setInterval(callback, intervalMs);
    return () => window.clearInterval(intervalId);
  }, [callback, intervalMs, isActive]);
}

export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const timeoutId = window.setTimeout(() => setDebouncedValue(value), delayMs);
    return () => window.clearTimeout(timeoutId);
  }, [value, delayMs]);
  return debouncedValue;
}

const PROPOSALS_CHANGED_EVENT = 'meeting-recorder:proposals-changed';

/** Tells other parts of the page (the pending count in the top bar) that proposals changed. */
export function notifyProposalsChanged(): void {
  window.dispatchEvent(new Event(PROPOSALS_CHANGED_EVENT));
}

export function useProposalsChanged(callback: () => void): void {
  useEffect(() => {
    window.addEventListener(PROPOSALS_CHANGED_EVENT, callback);
    return () => window.removeEventListener(PROPOSALS_CHANGED_EVENT, callback);
  }, [callback]);
}
