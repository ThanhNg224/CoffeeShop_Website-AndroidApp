import { useState } from 'react';
import { Button, FlatList, Image, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { Id, ShopGateway, User } from '../../shared/shop';
import { OrderSheet } from '../cart/OrderSheet';
import { useResource } from '../../shared/useResource';

type Props = { gateway: Pick<ShopGateway, 'menu' | 'product' | 'submitOrder'>; user: User; home?: boolean };

export function MenuScreen({ gateway, user, home = false }: Props) {
  const { state, retry } = useResource(gateway.menu);
  const [selection, setSelection] = useState<Id | null>(null);
  return (
    <SafeAreaView style={styles.screen} edges={['bottom', 'left', 'right']}>
      <FlatList
        contentContainerStyle={styles.list}
        data={state.status === 'ready' ? state.value : []}
        keyExtractor={(item) => String(item.id)}
        ListHeaderComponent={home ? <Text style={styles.heading} accessibilityRole="header">Welcome, {user.username}!</Text> : undefined}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text accessibilityLiveRegion="polite">
              {state.status === 'loading' ? 'Loading menu…' : state.status === 'error' ? 'Could not load the menu.' : 'No items available.'}
            </Text>
            {state.status === 'error' && <Button title="Retry menu" onPress={retry} />}
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.item}>
            {item.image && <Image source={{ uri: item.image }} style={styles.image} accessibilityIgnoresInvertColors />}
            <View style={styles.description}>
              <Text style={styles.itemTitle}>{item.name}</Text>
              {item.price ? <Text>{item.price} VNĐ</Text> : <Text>Price unavailable</Text>}
              <Button title="Details" accessibilityLabel={`Details for ${item.name}`} onPress={() => setSelection(item.id)} />
            </View>
          </View>
        )}
      />
      {selection !== null && (
        <OrderSheet key={String(selection)} id={selection} user={user} load={gateway.product} submit={gateway.submitOrder} onClose={() => setSelection(null)} />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#fff6f2' },
  list: { gap: 12, padding: 16 },
  heading: { fontSize: 24, fontWeight: '700', color: '#602323' },
  item: { flexDirection: 'row', gap: 12, borderRadius: 10, padding: 12, backgroundColor: '#fff', marginBottom: 12 },
  itemTitle: { fontWeight: '600', fontSize: 18, color: '#221c19' },
  image: { width: 72, height: 72, borderRadius: 5 },
  description: { flex: 1, alignItems: 'flex-start', gap: 8 },
  empty: { gap: 12, paddingVertical: 20 },
});
