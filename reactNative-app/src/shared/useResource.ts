import { useEffect, useState } from 'react';

type Loader<T> = (signal: AbortSignal) => Promise<T>;
type Result<T> = { status: 'ready'; value: T } | { status: 'error' };
type Snapshot<T> = { load: Loader<T>; attempt: number; result: Result<T> };

export function useResource<T>(load: Loader<T>) {
  const [snapshot, setSnapshot] = useState<Snapshot<T> | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal).then(
      (value) => {
        if (!controller.signal.aborted) setSnapshot({ load, attempt, result: { status: 'ready', value } });
      },
      () => {
        if (!controller.signal.aborted) setSnapshot({ load, attempt, result: { status: 'error' } });
      },
    );
    return () => controller.abort();
  }, [load, attempt]);

  const state = snapshot?.load === load && snapshot.attempt === attempt ? snapshot.result : { status: 'loading' as const };
  return { state, retry: () => setAttempt((value) => value + 1) };
}
