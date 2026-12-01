import React from 'react';
import { Text } from 'react-native';
import { Screen, Button } from '../components';
import { colors } from '../theme';
import { useAuth } from '../auth';

export default function AccountScreen({ navigation }) {
  const { user, signOut } = useAuth();
  if (!user) {
    return (
      <Screen>
        <Text style={{ color: colors.charcoal, fontSize: 16 }}>You're not signed in.</Text>
        <Button title="Get started" onPress={() => navigation.navigate('Login')} />
      </Screen>
    );
  }
  return (
    <Screen>
      <Text accessibilityRole="header" style={{ fontSize: 24, fontWeight: '800', color: colors.ink }}>{user.name || 'Your account'}</Text>
      <Text style={{ color: colors.charcoal }}>{user.email}</Text>
      <Text style={{ color: colors.charcoal }}>Role: {user.role || 'passenger'}</Text>
      {user.role === 'driver' && <Button title="Driver dashboard" variant="secondary" onPress={() => navigation.navigate('Dashboard')} />}
      {user.role === 'driver' && <Button title="Publish a ride" onPress={() => navigation.navigate('PublishRide')} />}
      <Button title="Log out" variant="ghost" onPress={signOut} />
    </Screen>
  );
}
