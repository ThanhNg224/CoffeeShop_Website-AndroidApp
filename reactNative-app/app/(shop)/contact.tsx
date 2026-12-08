import { useShop } from '../../src/composition/ShopProvider';
import { ContactScreen } from '../../src/features/info/InfoScreens';

export default function Contact() {
  const { gateway } = useShop();
  return <ContactScreen submit={gateway.feedback} />;
}
