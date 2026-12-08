import { useEffect, useState } from 'react';
import { mobileApi } from './apiBase';

export function useMenu() {
  const [state, setState] = useState({ items: [], loading: true, failed: false });
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    setState({ items: [], loading: true, failed: false });
    mobileApi.menu(controller.signal).then(
      (items) => active && setState({ items, loading: false, failed: false }),
      () => active && setState({ items: [], loading: false, failed: true }),
    );
    return () => {
      active = false;
      controller.abort();
    };
  }, [revision]);
  return { ...state, retry: () => setRevision((value) => value + 1) };
}
