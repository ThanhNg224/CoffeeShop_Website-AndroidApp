import { Redirect, Stack } from 'expo-router';
import { useShop } from '../../src/composition/ShopProvider';

export default function ShopLayout() {
  const { user } = useShop();
  if (!user) return <Redirect href="/" />;
  return (
    <Stack>
      <Stack.Screen name="home" options={{ title: 'Coffee Shop' }} />
      <Stack.Screen name="menu" options={{ title: 'Menu' }} />
      <Stack.Screen name="about" options={{ title: 'About us' }} />
      <Stack.Screen name="contact" options={{ title: 'Contact' }} />
    </Stack>
  );
}
