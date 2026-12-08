import { useRouter } from 'expo-router';
import { Button, Image, StyleSheet, View } from 'react-native';
import { useShop } from '../../src/composition/ShopProvider';
import { MenuScreen } from '../../src/features/menu/MenuScreen';
import banner from '../../components/images/image5.png';

export default function Home() {
  const { gateway, user, signOut } = useShop();
  const router = useRouter();
  if (!user) return null;
  return (
    <View style={styles.page}>
      <Image source={banner} style={styles.banner} accessibilityIgnoresInvertColors />
      <View style={styles.actions}>
        <Button title="Menu" onPress={() => router.push('/menu')} />
        <Button title="About us" onPress={() => router.push('/about')} />
        <Button title="Sign out" onPress={signOut} />
      </View>
      <MenuScreen gateway={gateway} user={user} home />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  banner: { width: '100%', height: 136 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', padding: 8, gap: 8 },
});
