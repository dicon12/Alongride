import React, { useState } from 'react';
import { View, Text } from 'react-native';
import { Screen, Button, Field, ErrorText, Badge, Card } from '../components';
import { colors } from '../theme';
import { useAuth } from '../auth';

export const isVerified = (u) => !!(u && u.profile && u.profile.phone && u.profile.plate && u.profile.vehicle);

export default function DriverProfileScreen({ navigation }) {
  const { user, updateProfile } = useAuth();
  const p = (user && user.profile) || {};
  const [phone, setPhone] = useState(p.phone || '');
  const [vehicle, setVehicle] = useState(p.vehicle || '');
  const [colour, setColour] = useState(p.colour || '');
  const [plate, setPlate] = useState(p.plate || '');
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);

  async function save() {
    if (!/^[+\d][\d\s-]{7,}$/.test(phone.trim())) return setError('Enter a valid phone number.');
    if (!vehicle.trim()) return setError('Enter your car make and model.');
    if (plate.trim().length < 4) return setError('Enter your plate number.');
    setError(''); setSaved(false); setLoading(true);
    try {
      await updateProfile({ phone: phone.trim(), vehicle: vehicle.trim(), colour: colour.trim(), plate: plate.trim().toUpperCase() });
      setSaved(true);
    } catch (e) { setError(e.message); }
    setLoading(false);
  }

  return (
    <Screen>
      <Card style={{ gap: 8 }}>
        <Text accessibilityRole="header" style={{ fontSize: 20, fontWeight: '900', color: colors.ink }}>Driver verification</Text>
        <Text style={{ color: colors.charcoal }}>
          Passengers see your car and plate before they ride. Complete your details to get the verified badge.
        </Text>
        {isVerified(user) ? <View style={{ alignSelf: 'flex-start' }}><Badge text="VERIFIED DRIVER" /></View>
          : <Text style={{ color: colors.charcoal, opacity: 0.7, fontWeight: '700' }}>Not verified yet</Text>}
      </Card>
      <Field label="Phone number" value={phone} onChangeText={setPhone} keyboardType="phone-pad" autoComplete="tel" placeholder="0803 000 0000" />
      <Field label="Car make and model" value={vehicle} onChangeText={setVehicle} placeholder="Toyota Corolla" />
      <Field label="Car colour" value={colour} onChangeText={setColour} placeholder="Silver" />
      <Field label="Plate number" value={plate} onChangeText={setPlate} autoCapitalize="characters" placeholder="ABC-123-XY" />
      <ErrorText>{error}</ErrorText>
      {saved && <Text accessibilityRole="alert" style={{ color: colors.trust, fontWeight: '800' }}>✓ Saved. Your details are up to date.</Text>}
      <Button title="Save details" onPress={save} loading={loading} />
      {saved && <Button title="Back to dashboard" variant="ghost" onPress={() => navigation.goBack()} />}
    </Screen>
  );
}
