import React, { useRef, useState } from 'react';
import { View, Text } from 'react-native';
import { Screen, Button, Field, ErrorText, ChipPicker, Card } from '../components';
import { colors } from '../theme';
import { useAuth } from '../auth';
import { Brand } from './LoginScreen';

const roles = ['passenger', 'driver', 'parcel sender'];

export default function RegisterScreen({ navigation }) {
  const { signUp } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('passenger');
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const emailRef = useRef(null);
  const passwordRef = useRef(null);

  async function submit() {
    const e = {};
    if (!name.trim()) e.name = 'Enter your name.';
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) e.email = 'Enter a valid email address.';
    if (password.length < 6) e.password = 'Use at least 6 characters.';
    setErrors(e);
    setError('');
    if (Object.keys(e).length) return;
    setLoading(true);
    try {
      await signUp({ name: name.trim(), email: email.trim(), password, role });
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  }

  return (
    <Screen style={{ paddingTop: 24, gap: 20 }}>
      <Brand />
      <View style={{ alignItems: 'center', gap: 4 }}>
        <Text accessibilityRole="header" style={{ fontSize: 30, fontWeight: '900', color: colors.ink, letterSpacing: -0.5 }}>Create your account</Text>
        <Text style={{ color: colors.charcoal, opacity: 0.75, textAlign: 'center' }}>Join your neighbours and start sharing rides.</Text>
      </View>
      <Card style={{ gap: 16, padding: 22 }}>
        <Field label="Full name" value={name} onChangeText={setName} error={errors.name} autoComplete="name" returnKeyType="next"
          onSubmitEditing={() => emailRef.current && emailRef.current.focus()} />
        <Field label="Email" value={email} onChangeText={setEmail} error={errors.email} ref={emailRef} autoCapitalize="none" keyboardType="email-address"
          autoComplete="email" returnKeyType="next" onSubmitEditing={() => passwordRef.current && passwordRef.current.focus()} />
        <Field label="Password" value={password} onChangeText={setPassword} error={errors.password} ref={passwordRef} secureTextEntry
          autoCapitalize="none" returnKeyType="go" onSubmitEditing={submit} placeholder="At least 6 characters" />
        <ChipPicker label="I am a" options={roles} value={role} onChange={(r) => setRole(r || 'passenger')} />
        <ErrorText>{error}</ErrorText>
        <Button title="Create account" onPress={submit} loading={loading} />
      </Card>
      <View style={{ alignItems: 'center', gap: 2 }}>
        <Text style={{ color: colors.charcoal }}>Already have an account?</Text>
        <Button title="Sign in" variant="ghost" onPress={() => navigation.navigate('Login')} />
      </View>
    </Screen>
  );
}
