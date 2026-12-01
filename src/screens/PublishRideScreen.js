import React, { useState } from 'react';
import { Text } from 'react-native';
import { Screen, Button, Field, ChipPicker, ErrorText, Card } from '../components';
import { neighbourhoods, colors } from '../theme';
import { publishRide } from '../api';
import { useAuth } from '../auth';

const days = ['Today', 'Tomorrow', 'In 2 days', 'In 3 days'];

export default function PublishRideScreen({ navigation }) {
  const { user, signOut } = useAuth();
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [day, setDay] = useState('Today');
  const [time, setTime] = useState('');
  const [seats, setSeats] = useState('3');
  const [fare, setFare] = useState('');
  const [visibility, setVisibility] = useState('public');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  if (!user) {
    return (
      <Screen>
        <Text style={{ color: colors.charcoal, fontSize: 16 }}>Log in as a driver to publish a ride.</Text>
        <Button title="Get started" onPress={() => navigation.navigate('Login')} />
      </Screen>
    );
  }
  if (user.role !== 'driver') {
    return (
      <Screen>
        <Text style={{ color: colors.charcoal, fontSize: 16 }}>Only driver accounts can publish rides. Choose "I'm a driver" when you get started to continue.</Text>
        <Button title="Switch to driver" onPress={signOut} />
      </Screen>
    );
  }

  if (!(user.profile && user.profile.plate)) {
    return (
      <Screen>
        <Card style={{ gap: 8 }}>
          <Text style={{ fontWeight: '800', fontSize: 18, color: colors.ink }}>Add your car first</Text>
          <Text style={{ color: colors.charcoal }}>Passengers need to know the car and plate to look out for.</Text>
        </Card>
        <Button title="Add car details" onPress={() => navigation.replace('DriverProfile')} />
      </Screen>
    );
  }

  async function submit() {
    const m = /^(\d{1,2})[:.](\d{2})$/.exec(time.trim());
    if (!origin || !destination) return setError('Choose where you start and where you are going.');
    if (origin === destination) return setError('Start and destination must differ.');
    if (!m || +m[1] > 23 || +m[2] > 59) return setError('Enter the departure time like 07:30.');
    const seatsN = Number(seats);
    if (!Number.isInteger(seatsN) || seatsN < 1 || seatsN > 8) return setError('Offer between 1 and 8 seats.');
    if (fare === '' || !(Number(fare) >= 0)) return setError('Enter a fare in naira.');
    const dt = new Date();
    dt.setDate(dt.getDate() + days.indexOf(day));
    dt.setHours(+m[1], +m[2], 0, 0);
    if (dt < new Date()) return setError('That time has already passed. Pick a later time or day.');
    setError('');
    setLoading(true);
    try {
      await publishRide({
        origin, destination, departureTime: dt.toISOString(),
        seats: seatsN, fare: Number(fare),
        womenOnly: visibility === 'women-only', visibility,
      });
      setDone(true);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <Screen>
        <Card style={{ gap: 10, padding: 20 }}>
          <Text accessibilityRole="header" style={{ fontSize: 24, fontWeight: '900', color: colors.ink }}>Ride published</Text>
          <Text style={{ color: colors.charcoal }}>{origin} → {destination}, {day.toLowerCase()} at {time}. Neighbours can now find and book it.</Text>
        </Card>
        <Button title="Go to dashboard" onPress={() => navigation.navigate('Tabs', { screen: 'Dashboard' })} />
        <Button title="Publish another" variant="ghost" onPress={() => { setDone(false); setOrigin(''); setDestination(''); setTime(''); setFare(''); }} />
      </Screen>
    );
  }

  return (
    <Screen>
      <ChipPicker label="From" options={neighbourhoods} value={origin} onChange={setOrigin} />
      <ChipPicker label="To" options={neighbourhoods} value={destination} onChange={setDestination} />
      <ChipPicker label="Day" options={days} value={day} onChange={(d) => setDay(d || 'Today')} />
      <Field label="Departure time (24h, e.g. 07:30)" value={time} onChangeText={setTime} placeholder="07:30" keyboardType="numbers-and-punctuation" />
      <Field label="Seats offered" value={seats} onChangeText={setSeats} keyboardType="number-pad" />
      <Field label="Fare per seat (₦)" value={fare} onChangeText={setFare} keyboardType="number-pad" placeholder="1500" />
      <ChipPicker label="Who can book" options={['public', 'women-only']} value={visibility} onChange={(v) => setVisibility(v || 'public')} />
      <ErrorText>{error}</ErrorText>
      <Button title="Publish ride" onPress={submit} loading={loading} />
    </Screen>
  );
}
