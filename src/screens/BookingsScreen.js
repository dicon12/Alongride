import React, { useCallback, useState } from 'react';
import { View, Text, ActivityIndicator } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Screen, Button, ErrorText, Card } from '../components';
import { colors, mono } from '../theme';
import { myBookings, cancelBooking, formatTime } from '../api';
import { useAuth } from '../auth';

export default function BookingsScreen({ navigation }) {
  const { user } = useAuth();
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    if (!user) return;
    setError('');
    try { setItems(await myBookings()); } catch (e) { setError(e.message); setItems([]); }
  }, [user]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function cancel(id) {
    setBusyId(id);
    try { await cancelBooking(id); await load(); } catch (e) { setError(e.message); }
    setBusyId(null);
  }

  if (!user) {
    return (
      <Screen>
        <Text style={{ color: colors.charcoal, fontSize: 16 }}>Log in to see your bookings.</Text>
        <Button title="Get started" onPress={() => navigation.navigate('Login')} />
      </Screen>
    );
  }

  return (
    <Screen>
      <ErrorText>{error}</ErrorText>
      {items === null && <ActivityIndicator color={colors.ink} accessibilityLabel="Loading bookings" />}
      {items && items.length === 0 && !error && <Text style={{ color: colors.charcoal }}>No bookings yet.</Text>}
      {(items || []).map((b) => {
        const ride = b.ride || {};
        const id = b.id || b._id;
        const cancelled = String(b.status || '').toLowerCase().startsWith('cancel');
        return (
          <Card key={id}>
            <Text style={{ fontWeight: '700', fontSize: 16, color: colors.ink }}>
              {ride.origin || '—'} → {ride.destination || '—'}
            </Text>
            <Text style={{ color: colors.charcoal }}>
              Departs {formatTime(ride.departureTime || ride.time)} · {b.seats ?? 1} seat(s) · {b.status || 'booked'}
            </Text>
            {(b.pin || b.ridePin) && !cancelled && (
              <Text style={{ fontFamily: mono, color: colors.ink, fontWeight: '700' }}>PIN {b.pin || b.ridePin}</Text>
            )}
            {!cancelled && (
              <Button title="Cancel booking" variant="ghost" loading={busyId === id} onPress={() => cancel(id)}
                accessibilityLabel={`Cancel booking ${ride.origin || ''} to ${ride.destination || ''}`} />
            )}
          </Card>
        );
      })}
    </Screen>
  );
}
