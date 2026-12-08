import { useEffect, useRef, useState } from 'react';
import { Button, KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { ShopGateway, User } from '../../shared/shop';

export function SignInScreen({ authenticate, onSignedIn }: { authenticate: ShopGateway['signIn']; onSignedIn: (user: User) => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState<'ready' | 'loading' | 'invalid' | 'unavailable'>('ready');
  const pending = useRef<AbortController | null>(null);
  useEffect(() => () => pending.current?.abort(), []);

  async function submit() {
    if (pending.current || !email.trim() || !password) return;
    const controller = new AbortController();
    pending.current = controller;
    setStatus('loading');
    try {
      const user = await authenticate({ email, password }, controller.signal);
      if (controller.signal.aborted) return;
      if (!user) {
        setStatus('invalid');
        return;
      }
      setPassword('');
      onSignedIn(user);
    } catch {
      if (!controller.signal.aborted) setStatus('unavailable');
    } finally {
      pending.current = null;
    }
  }

  const busy = status === 'loading';
  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.form}>
          <Text style={styles.title} accessibilityRole="header">Coffee Shop</Text>
          <Text>Sign in with your demo account.</Text>
          <TextInput style={styles.input} accessibilityLabel="Email" placeholder="Email" keyboardType="email-address" autoCapitalize="none" autoComplete="email" editable={!busy} value={email} onChangeText={setEmail} />
          <TextInput style={styles.input} accessibilityLabel="Password" placeholder="Password" secureTextEntry autoComplete="current-password" returnKeyType="go" editable={!busy} value={password} onChangeText={setPassword} onSubmitEditing={submit} />
          {status === 'invalid' && <Text accessibilityRole="alert">Invalid email or password.</Text>}
          {status === 'unavailable' && <Text accessibilityRole="alert">Unable to sign in. Check your connection and try again.</Text>}
          <Button title={busy ? 'Signing in…' : 'Sign in'} disabled={busy || !email.trim() || !password} onPress={submit} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#fff' },
  screen: { flex: 1, justifyContent: 'center', paddingHorizontal: 24 },
  form: { gap: 14, width: '100%', maxWidth: 480, alignSelf: 'center' },
  title: { fontSize: 30, fontWeight: '700', color: '#7c2424' },
  input: { minHeight: 48, borderWidth: 1, borderColor: '#7c7470', color: '#221c19', padding: 12, borderRadius: 6 },
});
