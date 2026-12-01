import React, { useEffect, useState } from 'react';
import { Text, Pressable, View, ActivityIndicator } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import * as Google from 'expo-auth-session/providers/google';
import { colors } from './theme';
import { useAuth } from './auth';
import { ErrorText } from './components';

WebBrowser.maybeCompleteAuthSession();

// OAuth client IDs from Google Cloud Console (see README). Without them the
// button explains what is missing instead of failing.
const ids = {
  webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
  androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID,
  iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
};
const configured = !!(ids.webClientId || ids.androidClientId || ids.iosClientId);

function Inner({ onDone, onError }) {
  const { signInWithGoogle } = useAuth();
  const [busy, setBusy] = useState(false);
  const [request, response, promptAsync] = Google.useIdTokenAuthRequest(ids);

  useEffect(() => {
    if (!response) return;
    if (response.type === 'success') {
      const idToken = response.params && response.params.id_token;
      if (!idToken) { onError('Google did not return an ID token.'); setBusy(false); return; }
      signInWithGoogle(idToken).then(onDone).catch((e) => onError(e.message)).finally(() => setBusy(false));
    } else {
      setBusy(false);
      if (response.type === 'error') onError('Google sign-in failed. Please try again.');
    }
  }, [response]);

  return (
    <Btn
      busy={busy}
      disabled={!request}
      onPress={() => { onError(''); setBusy(true); promptAsync().catch(() => setBusy(false)); }}
    />
  );
}

function Btn({ onPress, busy, disabled }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Continue with Google"
      accessibilityState={{ disabled: !!disabled, busy: !!busy }}
      onPress={disabled || busy ? undefined : onPress}
      style={({ pressed, focused }) => [{
        minHeight: 52, borderRadius: 999, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.white,
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 24,
        opacity: disabled ? 0.6 : 1, transform: [{ scale: pressed ? 0.98 : 1 }],
      }, focused && { outlineColor: colors.indigo, outlineWidth: 3, outlineStyle: 'solid', outlineOffset: 2 }]}
    >
      {busy ? <ActivityIndicator color={colors.ink} /> : (
        <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontWeight: '900', color: '#4285F4', fontSize: 14 }}>G</Text>
        </View>
      )}
      <Text style={{ color: colors.charcoal, fontWeight: '800', fontSize: 16 }}>Continue with Google</Text>
    </Pressable>
  );
}

export function GoogleButton({ onDone }) {
  const [error, setError] = useState('');
  return (
    <View style={{ gap: 10 }}>
      {configured ? (
        <Inner onDone={onDone} onError={setError} />
      ) : (
        <Btn onPress={() => setError('Google sign-in is not set up yet. Add the Google client IDs (see README).')} />
      )}
      <ErrorText>{error}</ErrorText>
    </View>
  );
}
