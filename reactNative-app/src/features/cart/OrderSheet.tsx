import { useCallback, useEffect, useRef, useState } from 'react';
import { Button, Image, KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { Id, ShopGateway, User } from '../../shared/shop';
import { createOrderGate, parseQuantity } from './draft';
import { useResource } from '../../shared/useResource';

type Props = { id: Id; user: User; load: ShopGateway['product']; submit: ShopGateway['submitOrder']; onClose: () => void };

export function OrderSheet({ id, user, load, submit, onClose }: Props) {
  const loader = useCallback((signal: AbortSignal) => load(id, signal), [id, load]);
  const { state, retry } = useResource(loader);
  const [draft, setDraft] = useState('1');
  const [order, setOrder] = useState<'ready' | 'submitting' | 'submitted' | 'uncertain'>('ready');
  const [orderGate] = useState(createOrderGate);
  const mounted = useRef(false);
  const pending = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  const quantity = parseQuantity(draft);
  function close() {
    if (!pending.current) onClose();
  }
  async function placeOrder() {
    if (quantity === null || pending.current || order !== 'ready') return;
    pending.current = true;
    setOrder('submitting');
    const result = await orderGate(() => submit(id, user, quantity));
    pending.current = false;
    if (mounted.current && result !== 'blocked') setOrder(result);
  }

  return (
    <Modal animationType="slide" transparent visible onRequestClose={close}>
      <KeyboardAvoidingView style={styles.overlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.sheet} accessibilityViewIsModal>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <Text style={styles.title} accessibilityRole="header">Order details</Text>
            {state.status === 'loading' && <Text accessibilityLiveRegion="polite">Loading item…</Text>}
            {state.status === 'error' && <>
              <Text accessibilityRole="alert">Could not load the item.</Text>
              <Button title="Retry item" onPress={retry} />
            </>}
            {state.status === 'ready' && <>
              <Text style={styles.itemName}>{state.value.name}</Text>
              {state.value.image && <Image source={{ uri: state.value.image }} style={styles.image} accessibilityIgnoresInvertColors />}
              {!!state.value.price && <Text>{state.value.price} VNĐ per item</Text>}
              {!!state.value.description && <Text>{state.value.description}</Text>}
              <Text>Quantity</Text>
              <TextInput style={styles.input} accessibilityLabel="Quantity" keyboardType="number-pad" value={draft} onChangeText={setDraft} editable={order === 'ready'} maxLength={3} />
              {quantity === null && <Text>Enter a quantity from 1 to 999.</Text>}
              {order !== 'submitted' && <Button title={order === 'submitting' ? 'Submitting…' : 'Place demo order'} disabled={order !== 'ready' || quantity === null} onPress={placeOrder} />}
              {order === 'submitted' && <Text accessibilityLiveRegion="polite">Order submitted.</Text>}
              {order === 'uncertain' && <Text accessibilityRole="alert">Could not confirm the order. Check before submitting again.</Text>}
            </>}
            <Button title="Close order details" disabled={order === 'submitting'} onPress={close} />
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: '#0008' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 18, borderTopRightRadius: 18, maxHeight: '90%' },
  content: { gap: 13, padding: 20, paddingBottom: 32 },
  title: { fontSize: 24, fontWeight: '700', color: '#602323' },
  itemName: { fontSize: 19, fontWeight: '600' },
  image: { width: 100, height: 100, borderRadius: 8 },
  input: { minHeight: 48, borderWidth: 1, borderColor: '#7c7470', color: '#221c19', paddingHorizontal: 12, borderRadius: 6 },
});
