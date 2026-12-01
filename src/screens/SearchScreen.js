import React, { useState } from 'react';
import { View, Text, ActivityIndicator } from 'react-native';
import { Screen, Button, Field, ChipPicker, ErrorText, DepartureBoard } from '../components';
import { neighbourhoods, colors } from '../theme';
import { searchRides } from '../api';

export default function SearchScreen({ navigation }) {
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [date, setDate] = useState('');
  const [state, setState] = useState({ status: 'idle', rides: [], error: '' });

  async function search() {
    setState({ status: 'loading', rides: [], error: '' });
    try {
      const rides = await searchRides({ origin, destination, date });
      setState({ status: 'done', rides, error: '' });
    } catch (e) {
      setState({ status: 'error', rides: [], error: e.message });
    }
  }

  return (
    <Screen>
      <ChipPicker label="From" options={neighbourhoods} value={origin} onChange={setOrigin} />
      <ChipPicker label="To" options={neighbourhoods} value={destination} onChange={setDestination} />
      <Field label="Date (optional, YYYY-MM-DD)" value={date} onChangeText={setDate} placeholder="2026-12-01" autoCapitalize="none" />
      <Button title="Search rides" onPress={search} loading={state.status === 'loading'} />
      {state.status === 'loading' && <ActivityIndicator color={colors.ink} accessibilityLabel="Loading rides" />}
      {state.status === 'error' && <ErrorText>{state.error}</ErrorText>}
      {state.status === 'done' && (
        <DepartureBoard
          rides={state.rides}
          status="live"
          emptyText="No rides match yet. Try other areas or publish one."
          onPressRide={(r) => navigation.navigate('RideDetail', { id: r.id, ride: r })}
        />
      )}
      {state.status === 'done' && state.rides.length === 0 && (
        <Text style={{ color: colors.charcoal }}>Nothing found for that route.</Text>
      )}
    </Screen>
  );
}
