import { useShop } from '../../src/composition/ShopProvider';
import { MenuScreen } from '../../src/features/menu/MenuScreen';

export default function Menu() {
  const { gateway, user } = useShop();
  return user ? <MenuScreen gateway={gateway} user={user} /> : null;
}
