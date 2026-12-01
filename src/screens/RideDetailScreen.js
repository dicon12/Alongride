import React, { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator } from 'react-native';
import { Screen, Button, ErrorText, Badge, Card } from '../components';
import { colors, mono } from '../theme';
import { getRide, bookRide, formatTime } from '../api';
import { useAuth } from '../auth';
import { RouteMap } from '../RouteMap';

export default function RideDetailScreen({ route, navigation }) {
  const { id, ride: initial } = route.params;
  const { user } = useAuth();
  const [ride, setRide] = useState(initial || null);
  const [error, setError] = useState('');
  const [booking, setBooking] = useState(false);
  const [pin, setPin] = useState(null);

  useEffect(() => {
    getRide(id).then(setRide).catch((e) => { if (!initial) setError(e.message); });
  }, [id]);

  async function book() {
    setError('');
    setBooking(true);
    try {
      const res = await bookRide(id, 1);
      const b = res.booking || res;
      setPin(b.pin || b.ridePin || b.rideAlongPin || 'Check Bookings');
    } catch (e) {
      setError(e.message);
    } finally {
      setBooking(false);
    }
  }

  if (!ride) {
    return (
      <Screen>
        {error ? <ErrorText>{error}</ErrorText> : <ActivityIndicator color={colors.ink} />}
      </Screen>
    );
  }

  const rows = [
    ['Driver', ride.driverName || 'Neighbour driver'],
    ['Departs', formatTime(ride.time)],
    ['Seats left', String(ride.seatsLeft ?? '?')],
    ['Fare', ride.fare != null ? `₦${Number(ride.fare).toLocaleString()}` : '—'],
  ];

  return (
    <Screen>
      <Text accessibilityRole="header" style={{ fontSize: 28, fontWeight: '900', color: colors.ink, letterSpacing: -0.5 }}>
        {ride.origin} → {ride.destination}
      </Text>
      {ride.womenOnly && <View style={{ alignSelf: 'flex-start' }}><Badge text="WOMEN ONLY" /></View>}
      <RouteMap origin={ride.origin} destination={ride.destination} />
      <Card style={{ padding: 0 }}>
        {rows.map(([k, v], i) => (
          <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between', padding: 14, borderTopWidth: i ? 1 : 0, borderTopColor: colors.line }}>
            <Text style={{ color: colors.charcoal, opacity: 0.75 }}>{k}</Text>
            <Text style={{ color: colors.charcoal, fontWeight: '700' }}>{v}</Text>
          </View>
        ))}
      </Card>
      {pin ? (
        <View accessible accessibilityLabel={`Booked. Your ride PIN is ${pin}`} style={{ backgroundColor: colors.ink, borderRadius: 16, padding: 22, alignItems: 'center', gap: 6 }}>
          <Text style={{ color: colors.paper }}>Seat booked. Show this PIN to your driver:</Text>
          <Text style={{ color: colors.ochre, fontFamily: mono, fontSize: 36, fontWeight: '700', letterSpacing: 6 }}>{pin}</Text>
        </View>
      ) : user ? (
        <Button title="Book a seat" onPress={book} loading={booking} />
      ) : (
        <>
          <Text style={{ color: colors.charcoal }}>Log in to book a seat.</Text>
          <Button title="Get started" onPress={() => navigation.navigate('Login')} />
        </>
      )}
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}
