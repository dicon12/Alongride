import React, { useRef, useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { Screen, Button, Field, ErrorText, Card } from '../components';
import { colors, mono } from '../theme';
import { useAuth } from '../auth';
import { USE_MOCK } from '../api';
import { GoogleButton } from '../GoogleButton';

export function Brand() {
  return (
    <View style={{ alignItems: 'center', gap: 6 }}>
      <View style={{ backgroundColor: colors.ink, borderRadius: 14, borderBottomWidth: 4, borderBottomColor: colors.ochre, paddingHorizontal: 16, paddingVertical: 10 }}>
        <Text style={{ color: colors.ochre, fontFamily: mono, fontWeight: '700', letterSpacing: 3, fontSize: 14 }}>ALONG RIDE</Text>
      </View>
    </View>
  );
}

export default function LoginScreen({ navigation }) {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const passwordRef = useRef(null);

  async function submit() {
    const e = {};
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) e.email = 'Enter a valid email address.';
    if (!password) e.password = 'Enter your password.';
    setErrors(e);
    setError('');
    if (Object.keys(e).length) return;
    setLoading(true);
    try {
      await signIn(email.trim(), password); // navigator switches to the app automatically
    } catch (err) {
      setError(err.status === 401 ? 'Wrong email or password.' : err.message);
      setLoading(false);
    }
  }

  return (
    <Screen style={{ paddingTop: 40, gap: 20 }}>
      <Brand />
      <View style={{ alignItems: 'center', gap: 4 }}>
        <Text accessibilityRole="header" style={{ fontSize: 30, fontWeight: '900', color: colors.ink, letterSpacing: -0.5 }}>Sign in</Text>
        <Text style={{ color: colors.charcoal, opacity: 0.75, textAlign: 'center' }}>Welcome back. Sign in to find or offer rides.</Text>
      </View>

      <Card style={{ gap: 16, padding: 22 }}>
        <Field
          label="Email" value={email} onChangeText={setEmail} error={errors.email}
          autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email"
          textContentType="emailAddress" returnKeyType="next" placeholder="you@example.com"
          onSubmitEditing={() => passwordRef.current && passwordRef.current.focus()}
        />
        <View style={{ gap: 4 }}>
          <Field
            label="Password" value={password} onChangeText={setPassword} error={errors.password}
            secureTextEntry={!show} autoCapitalize="none" autoComplete="password" textContentType="password"
            returnKeyType="go" onSubmitEditing={submit} ref={passwordRef} placeholder="Your password"
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={show ? 'Hide password' : 'Show password'}
            onPress={() => setShow((s) => !s)}
            style={({ focused }) => [{ alignSelf: 'flex-end', minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 },
              focused && { outlineColor: colors.indigo, outlineWidth: 3, outlineStyle: 'solid', outlineOffset: 2 }]}
          >
            <Text style={{ color: colors.indigo, fontWeight: '700' }}>{show ? 'Hide password' : 'Show password'}</Text>
          </Pressable>
        </View>
        <ErrorText>{error}</ErrorText>
        <Button title="Sign in" onPress={submit} loading={loading} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1, height: 1, backgroundColor: colors.line }} />
          <Text style={{ color: colors.charcoal, opacity: 0.6, fontWeight: '700' }}>or</Text>
          <View style={{ flex: 1, height: 1, backgroundColor: colors.line }} />
        </View>
        <GoogleButton onDone={() => {}} />
      </Card>

      <View style={{ alignItems: 'center', gap: 2 }}>
        <Text style={{ color: colors.charcoal }}>New to Along Ride?</Text>
        <Button title="Create an account" variant="ghost" onPress={() => navigation.navigate('Register')} />
      </View>
      {USE_MOCK && (
        <Text style={{ color: colors.charcoal, opacity: 0.6, textAlign: 'center', fontSize: 12 }}>
          Demo mode: accounts are saved on this device and passwords aren't checked.
        </Text>
      )}
    </Screen>
  );
}
