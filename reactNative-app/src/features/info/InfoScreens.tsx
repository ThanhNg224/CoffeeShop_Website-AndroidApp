import { useRef, useState } from 'react';
import { Button, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { Feedback, ShopGateway } from '../../shared/shop';

export function AboutScreen({ onContact }: { onContact: () => void }) {
  return (
    <View style={styles.page}>
      <Text style={styles.title} accessibilityRole="header">About Coffee Shop</Text>
      <Text>Explore our coffee, drinks, and food. This storefront is a learning demo built by a small team.</Text>
      <Button title="Contact us" onPress={onContact} />
    </View>
  );
}

const fields = [
  ['name', 'Name'], ['email', 'Email'], ['phoneNumber', 'Phone number'], ['feedback', 'Feedback'],
] as const;
const empty = { name: '', email: '', phoneNumber: '', feedback: '' };

export function ContactScreen({ submit }: { submit: ShopGateway['feedback'] }) {
  const [draft, setDraft] = useState<Feedback>(empty);
  const [state, setState] = useState<'ready' | 'sending' | 'sent' | 'error'>('ready');
  const pending = useRef(false);
  async function send() {
    if (pending.current || !draft.feedback.trim()) return;
    pending.current = true;
    setState('sending');
    try {
      if (await submit(draft)) {
        setState('sent');
        setDraft(empty);
      } else setState('error');
    } catch {
      setState('error');
    } finally {
      pending.current = false;
    }
  }
  return (
    <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
      <Text style={styles.title} accessibilityRole="header">Contact us</Text>
      <Text>Use sample details in the learning demo.</Text>
      {fields.map(([key, label]) => (
        <View key={key} style={styles.label}>
          <Text>{label}</Text>
          <TextInput style={styles.input} accessibilityLabel={label} value={draft[key]} autoCapitalize={key === 'email' ? 'none' : 'sentences'} multiline={key === 'feedback'} keyboardType={key === 'email' ? 'email-address' : key === 'phoneNumber' ? 'phone-pad' : 'default'} editable={state !== 'sending'} onChangeText={(value) => setDraft({ ...draft, [key]: value })} />
        </View>
      ))}
      <Button title={state === 'sending' ? 'Sending…' : 'Send feedback'} disabled={state === 'sending' || !draft.feedback.trim()} onPress={send} />
      {state === 'sent' && <Text accessibilityLiveRegion="polite">Feedback submitted.</Text>}
      {state === 'error' && <Text accessibilityRole="alert">Could not submit feedback. Please try again.</Text>}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { gap: 14, padding: 20 },
  label: { gap: 4 },
  title: { fontSize: 24, fontWeight: '700', color: '#602323' },
  input: { minHeight: 48, borderWidth: 1, borderColor: '#7c7470', color: '#221c19', padding: 12, borderRadius: 6 },
});
