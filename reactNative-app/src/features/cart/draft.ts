import { MAX_QUANTITY } from '../../shared/shop.ts';

export function parseQuantity(draft: string): number | null {
  if (!/^[0-9]+$/.test(draft)) return null;
  const quantity = Number(draft);
  return Number.isSafeInteger(quantity) && quantity >= 1 && quantity <= MAX_QUANTITY ? quantity : null;
}

// Close-to-retry is intentional: a transport failure does not prove an order was not placed.
type OrderTask = () => Promise<void>;
export function createOrderGate() {
  let state: 'ready' | 'submitting' | 'submitted' | 'uncertain' = 'ready';
  return async (submit: OrderTask) => {
    if (state !== 'ready') return 'blocked' as const;
    state = 'submitting';
    try {
      await submit();
      state = 'submitted';
      return state;
    } catch {
      state = 'uncertain';
      return state;
    }
  };
}
