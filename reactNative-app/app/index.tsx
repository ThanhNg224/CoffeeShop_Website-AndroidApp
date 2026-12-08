import { Redirect } from 'expo-router';
import { useShop } from '../src/composition/ShopProvider';
import { SignInScreen } from '../src/features/auth/SignInScreen';

export default function Index() {
  const { gateway, user, signIn } = useShop();
  if (user) return <Redirect href="/home" />;
  return <SignInScreen authenticate={gateway.signIn} onSignedIn={signIn} />;
}
