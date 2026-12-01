import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import * as api from './api';

const KEY = 'alongride.session';
const AuthContext = createContext(null);

async function save(value) {
  try {
    if (Platform.OS === 'web') {
      if (value) localStorage.setItem(KEY, value); else localStorage.removeItem(KEY);
    } else if (value) await SecureStore.setItemAsync(KEY, value);
    else await SecureStore.deleteItemAsync(KEY);
  } catch (e) { /* storage unavailable: session just won't persist */ }
}
async function load() {
  try {
    return Platform.OS === 'web' ? localStorage.getItem(KEY) : await SecureStore.getItemAsync(KEY);
  } catch (e) { return null; }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const raw = await load();
      try {
        if (raw) {
          const s = JSON.parse(raw);
          api.setToken(s.token);
          setUser(s.user);
        }
      } catch (e) { /* corrupt session */ }
      setLoading(false);
    })();
  }, []);

  const finish = useCallback(async (res) => {
    api.setToken(res.token);
    setUser(res.user);
    await save(JSON.stringify({ token: res.token, user: res.user }));
  }, []);

  const signIn = useCallback(async (email, password) => finish(await api.login(email, password)), [finish]);
  const updateProfile = useCallback(async (profile) => {
    const res = await api.updateProfile(profile);
    const u = res.user || res;
    setUser((prev) => {
      const next = { ...prev, ...u };
      load().then((raw) => { try { const s = JSON.parse(raw); save(JSON.stringify({ ...s, user: next })); } catch (e) { /* ignore */ } });
      return next;
    });
  }, []);
  const signInAs = useCallback(async (name, role) => { const res = await api.guestLogin(name, role); await finish(res); return res.user; }, [finish]);
  const signInWithGoogle = useCallback(async (idToken) => finish(await api.googleLogin(idToken)), [finish]);
  // role: 'passenger' | 'driver' | 'parcel sender'
  const signUp = useCallback(async ({ name, email, password, role }) =>
    finish(await api.register({ name, email, password, role })), [finish]);
  const signOut = useCallback(async () => {
    api.setToken(null);
    setUser(null);
    await save(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signInAs, updateProfile, signInWithGoogle, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
