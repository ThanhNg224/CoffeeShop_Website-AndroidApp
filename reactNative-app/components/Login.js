import { useSession } from '../session';
import { mobileApi } from '../apiBase';
import React, { useRef, useState } from 'react';
import { View, Text, TextInput, Button, StyleSheet, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const navigation = useNavigation();
  const { setUser } = useSession();

  const [submitting, setSubmitting] = useState(false);
  const inFlight = useRef(false);

  const handleSubmit = async () => {
    if (inFlight.current) return;
    if (!email.trim() || !password) {
      Alert.alert('Enter your email and password');
      return;
    }
    inFlight.current = true;
    setSubmitting(true);
    try {
      const user = await mobileApi.login({ email, password });
      if (user) {
        setPassword('');
        setUser(user);
        navigation.replace('Home');
      } else {
        Alert.alert('Invalid credentials', 'Please try again.');
      }
    } catch {
      Alert.alert('Unable to sign in', 'Check your connection and try again.');
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Email</Text>
      <TextInput
        style={styles.input}
        placeholder="Enter Email"
        accessibilityLabel="Email"
        autoComplete="email"
        editable={!submitting}
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
      />
      <Text style={styles.label}>Password</Text>
      <TextInput
        style={styles.input}
        placeholder="Enter Password"
        accessibilityLabel="Password"
        autoComplete="current-password"
        editable={!submitting}
        returnKeyType="go"
        onSubmitEditing={handleSubmit}
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />
      <Button title={submitting ? "Signing in…" : "Login"} disabled={submitting} onPress={handleSubmit} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
    backgroundColor: '#fff',
  },
  label: {
    fontSize: 18,
    marginBottom: 10,
  },
  input: {
    height: 40,
    borderColor: '#ccc',
    borderWidth: 1,
    marginBottom: 20,
    paddingHorizontal: 10,
  },
});

export default Login;