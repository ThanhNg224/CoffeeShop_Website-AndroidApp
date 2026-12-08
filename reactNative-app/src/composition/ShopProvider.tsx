import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import type { ShopGateway, User } from '../shared/shop';

type ShopContextValue = {
  gateway: ShopGateway;
  user: User | null;
  signIn: (user: User) => void;
  signOut: () => void;
};
const ShopContext = createContext<ShopContextValue | null>(null);

export function ShopProvider({ gateway, children }: { gateway: ShopGateway; children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const value = useMemo(() => ({ gateway, user, signIn: setUser, signOut: () => setUser(null) }), [gateway, user]);
  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}

export function useShop() {
  const shop = useContext(ShopContext);
  if (!shop) throw new Error('ShopProvider is missing.');
  return shop;
}
