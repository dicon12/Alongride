import React, { useCallback, useState } from 'react';
import { View, Text, ActivityIndicator } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Screen, Button, ErrorText, Card, Field, Badge, ChipPicker } from '../components';
import { colors, mono } from '../theme';
import { myRides, verifyPin, cancelRide, startRide, completeRide, repeatRide, formatTime } from '../api';
import { useAuth } from '../auth';
import { isVerified } from './DriverProfileScreen';

const naira = (n) => `₦${Math.round(n).toLocaleString()}`;
const statusOf = (r) => String(r.status || 'active').toLowerCase();
const isLive = (r) => ['active', 'in_progress'].includes(statusOf(r));
const seatsOf = (r) => ({ total: Number(r.seats ?? 0) || 0, booked: Math.max(0, (Number(r.seats ?? 0) || 0) - (Number(r.seatsLeft ?? r.seats ?? 0) || 0)) });

// Earned = passengers who boarded / finished. Pending = booked, not yet on board.
function money(r) {
  const fare = Number(r.fare) || 0;
  let earned = 0, pending = 0, passengers = 0;
  (r.bookings || []).forEach((b) => {
    const v = (Number(b.seats) || 1) * fare;
    if (b.status === 'boarded' || b.status === 'completed') { earned += v; passengers += Number(b.seats) || 1; }
    else if (b.status === 'booked' && isLive(r)) pending += v;
  });
  return { earned, pending, passengers };
}

const ymd = (d) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
function dayLabel(t) {
  const d = new Date(t);
  if (isNaN(d)) return '';
  const a = new Date();
  const diff = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(a.getFullYear(), a.getMonth(), a.getDate())) / 86400000);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  return d.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' });
}

function Stat({ label, value }) {
  return (
    <Card style={{ flexGrow: 1, flexBasis: 140, gap: 2 }}>
      <Text style={{ color: colors.indigo, fontWeight: '800', fontSize: 11, letterSpacing: 1 }}>{label}</Text>
      <Text style={{ color: colors.ink, fontFamily: mono, fontWeight: '700', fontSize: 24 }}>{value}</Text>
    </Card>
  );
}

const H = ({ children }) => (
  <Text accessibilityRole="header" style={{ fontSize: 20, fontWeight: '900', color: colors.ink, marginTop: 6 }}>{children}</Text>
);

function RideCard({ ride, onChanged }) {
  const [pin, setPin] = useState('');
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [busy, setBusy] = useState('');
  const [confirming, setConfirming] = useState(false);
  const st = statusOf(ride);
  const live = isLive(ride);
  const { total, booked } = seatsOf(ride);
  const passengers = (ride.bookings || []).filter((b) => b.status !== 'no_show');
  const { earned, pending } = money(ride);
  const waiting = passengers.some((b) => b.status === 'booked');

  async function run(key, fn, okText) {
    setBusy(key); setMsg({ type: '', text: '' });
    try { const res = await fn(); if (okText) setMsg({ type: 'ok', text: okText(res) }); onChanged(); }
    catch (e) { setMsg({ type: 'error', text: e.message }); setConfirming(false); }
    setBusy('');
  }
  function check() {
    if (pin.trim().length < 4) { setMsg({ type: 'error', text: 'Enter the 4-digit PIN.' }); return; }
    run('pin', () => verifyPin(ride.id, pin.trim()), (r) => { setPin(''); return `${(r.booking || {}).passengerName || 'Passenger'} is on board.`; });
  }

  return (
    <Card style={{ opacity: live ? 1 : 0.75, gap: 10 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
        <Text style={{ flex: 1, fontSize: 17, fontWeight: '800', color: colors.ink }}>{ride.origin} → {ride.destination}</Text>
        <Text style={{ fontFamily: mono, fontWeight: '700', color: colors.ink, fontSize: 18 }}>{formatTime(ride.time)}</Text>
      </View>
      <Text style={{ color: colors.charcoal }}>
        {dayLabel(ride.time)} · {booked}/{total} seats booked · {naira(Number(ride.fare) || 0)} per seat
      </Text>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        {ride.womenOnly && <Badge text="WOMEN ONLY" />}
        {st === 'in_progress' && <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 12, letterSpacing: 0.8 }}>● IN PROGRESS</Text>}
        {st === 'completed' && <Text style={{ color: colors.charcoal, fontWeight: '800', fontSize: 12 }}>COMPLETED · earned {naira(earned)}</Text>}
        {st === 'cancelled' && <Text style={{ color: colors.charcoal, fontWeight: '800', fontSize: 12 }}>CANCELLED</Text>}
        {live && pending > 0 && <Text style={{ color: colors.charcoal, fontSize: 12 }}>{naira(pending)} pending</Text>}
      </View>

      {st !== 'cancelled' && (
        <View style={{ gap: 4 }}>
          <Text style={{ color: colors.indigo, fontWeight: '800', fontSize: 12, letterSpacing: 0.8 }}>PASSENGERS</Text>
          {passengers.length === 0 && <Text style={{ color: colors.charcoal, opacity: 0.7 }}>No bookings yet.</Text>}
          {passengers.map((b) => (
            <View key={b.id} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ color: colors.charcoal }}>{b.passengerName || 'Passenger'} · {b.seats ?? 1} seat(s)</Text>
              <Text style={{ color: colors.charcoal, fontWeight: '700' }}>{b.status === 'booked' ? 'Waiting' : 'On board'}</Text>
            </View>
          ))}
        </View>
      )}

      {live && waiting && (
        <View style={{ gap: 8 }}>
          <Field label="Check passenger PIN" value={pin} onChangeText={setPin} keyboardType="number-pad" maxLength={4} placeholder="0000" onSubmitEditing={check} />
          <Button title="Check PIN" variant="secondary" onPress={check} loading={busy === 'pin'} />
        </View>
      )}
      {msg.text ? (msg.type === 'error' ? <ErrorText>{msg.text}</ErrorText>
        : <Text accessibilityRole="alert" style={{ color: colors.trust, fontWeight: '700' }}>✓ {msg.text}</Text>) : null}

      {st === 'active' && <Button title="Start ride" onPress={() => run('start', () => startRide(ride.id))} loading={busy === 'start'} />}
      {st === 'in_progress' && <Button title="Complete ride" onPress={() => run('done', () => completeRide(ride.id))} loading={busy === 'done'} />}
      {(st === 'completed' || st === 'cancelled' || st === 'active') && (
        <Button title="Repeat tomorrow" variant="ghost" onPress={() => run('repeat', () => repeatRide(ride.id, 1), () => 'Ride repeated for the next day.')} loading={busy === 'repeat'} />
      )}
      {st === 'active' && (confirming ? (
        <View style={{ gap: 8 }}>
          <Text style={{ color: colors.charcoal }}>Cancel this ride? Passengers' bookings will be cancelled.</Text>
          <Button title="Yes, cancel ride" variant="secondary" onPress={() => run('cancel', () => cancelRide(ride.id))} loading={busy === 'cancel'} />
          <Button title="Keep ride" variant="ghost" onPress={() => setConfirming(false)} />
        </View>
      ) : (
        <Button title="Cancel ride" variant="ghost" onPress={() => setConfirming(true)} />
      ))}
    </Card>
  );
}

function EarningsView({ list }) {
  const now = new Date();
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(now); d.setDate(d.getDate() - (6 - i)); return d; });
  const byDay = days.map((d) => list.filter((r) => ymd(new Date(r.time)) === ymd(d)).reduce((a, r) => a + money(r).earned, 0));
  const max = Math.max(1, ...byDay);
  const total = list.reduce((a, r) => a + money(r).earned, 0);
  const pending = list.reduce((a, r) => a + money(r).pending, 0);
  const paid = list.filter((r) => money(r).earned > 0).reverse();
  return (
    <>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        <Stat label="TOTAL EARNED" value={naira(total)} />
        <Stat label="PENDING" value={naira(pending)} />
      </View>
      <Card style={{ gap: 10 }}>
        <Text style={{ color: colors.indigo, fontWeight: '800', fontSize: 11, letterSpacing: 1 }}>LAST 7 DAYS</Text>
        <View accessible accessibilityLabel={`Earnings last 7 days: ${byDay.map((v) => naira(v)).join(', ')}`} style={{ flexDirection: 'row', alignItems: 'flex-end', height: 110, gap: 8 }}>
          {byDay.map((v, i) => (
            <View key={i} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: '100%', gap: 4 }}>
              <View style={{ width: '100%', height: Math.max(3, (v / max) * 80), backgroundColor: i === 6 ? colors.ink : colors.indigo, borderRadius: 6, opacity: v ? 1 : 0.25 }} />
              <Text style={{ fontSize: 11, color: colors.charcoal }}>{days[i].toLocaleDateString([], { weekday: 'narrow' })}</Text>
            </View>
          ))}
        </View>
      </Card>
      <H>Paid rides</H>
      {paid.length === 0 && <Text style={{ color: colors.charcoal }}>Earnings appear once passengers board.</Text>}
      {paid.map((r) => (
        <Card key={r.id} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: '800', color: colors.ink }}>{r.origin} → {r.destination}</Text>
            <Text style={{ color: colors.charcoal, fontSize: 13 }}>{dayLabel(r.time)} · {formatTime(r.time)} · {money(r).passengers} passenger(s)</Text>
          </View>
          <Text style={{ fontFamily: mono, fontWeight: '700', color: colors.ink }}>{naira(money(r).earned)}</Text>
        </Card>
      ))}
    </>
  );
}

export default function DriverDashboardScreen({ navigation }) {
  const { user, signOut } = useAuth();
  const [rides, setRides] = useState(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('Overview');

  const load = useCallback(async () => {
    if (!user) return;
    setError('');
    try { setRides(await myRides()); } catch (e) { setError(e.message); setRides([]); }
  }, [user]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (!user) {
    return (
      <Screen>
        <Text style={{ color: colors.charcoal, fontSize: 16 }}>Get started as a driver to see your dashboard.</Text>
        <Button title="Get started" onPress={() => navigation.navigate('Login')} />
      </Screen>
    );
  }
  if (user.role !== 'driver') {
    return (
      <Screen>
        <Text style={{ color: colors.charcoal, fontSize: 16 }}>The dashboard is for drivers. Log out and choose "I'm a driver" to offer rides.</Text>
        <Button title="Switch to driver" onPress={signOut} />
      </Screen>
    );
  }

  const list = rides || [];
  const live = list.filter(isLive);
  const history = list.filter((r) => !isLive(r)).reverse();
  const next = live.find((r) => statusOf(r) === 'in_progress') || live[0];
  const today = list.filter((r) => ymd(new Date(r.time)) === ymd(new Date())).reduce((a, r) => a + money(r).earned, 0);
  const totalEarned = list.reduce((a, r) => a + money(r).earned, 0);
  const completed = list.filter((r) => statusOf(r) === 'completed').length;
  const carried = list.reduce((a, r) => a + money(r).passengers, 0);

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <Text accessibilityRole="header" style={{ fontSize: 28, fontWeight: '900', color: colors.ink, letterSpacing: -0.5, flex: 1 }}>
          Hi{user.name ? `, ${user.name.split(' ')[0]}` : ''}
        </Text>
        {isVerified(user) && <Badge text="VERIFIED" />}
      </View>
      <ChipPicker label="View" options={['Overview', 'Rides', 'Earnings']} value={tab} onChange={(v) => v && setTab(v)} />
      <ErrorText>{error}</ErrorText>
      {rides === null && <ActivityIndicator color={colors.ink} accessibilityLabel="Loading your rides" />}

      {rides !== null && !error && tab === 'Overview' && (
        <>
          {!isVerified(user) && (
            <Card style={{ gap: 8 }}>
              <Text style={{ fontWeight: '800', color: colors.ink, fontSize: 16 }}>Add your car details</Text>
              <Text style={{ color: colors.charcoal }}>Passengers trust verified drivers. Add your phone, car and plate to publish rides and get the badge.</Text>
              <Button title="Add car details" variant="secondary" onPress={() => navigation.navigate('DriverProfile')} />
            </Card>
          )}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
            <Stat label="TODAY" value={naira(today)} />
            <Stat label="TOTAL EARNED" value={naira(totalEarned)} />
            <Stat label="TRIPS DONE" value={String(completed)} />
            <Stat label="PASSENGERS" value={String(carried)} />
          </View>
          <H>{next && statusOf(next) === 'in_progress' ? 'Ride in progress' : 'Next ride'}</H>
          {next ? <RideCard ride={next} onChanged={load} /> : <Text style={{ color: colors.charcoal }}>No upcoming rides. Publish one to get passengers.</Text>}
          <Button title="Publish a ride" onPress={() => navigation.navigate('PublishRide')} />
          {isVerified(user) && <Button title="Car and profile details" variant="ghost" onPress={() => navigation.navigate('DriverProfile')} />}
        </>
      )}

      {rides !== null && !error && tab === 'Rides' && (
        <>
          <Button title="Publish a ride" onPress={() => navigation.navigate('PublishRide')} />
          <H>Upcoming</H>
          {live.length === 0 && <Text style={{ color: colors.charcoal }}>You have no upcoming rides.</Text>}
          {live.map((r) => <RideCard key={r.id} ride={r} onChanged={load} />)}
          <H>History</H>
          {history.length === 0 && <Text style={{ color: colors.charcoal }}>Completed and cancelled rides show here.</Text>}
          {history.map((r) => <RideCard key={r.id} ride={r} onChanged={load} />)}
        </>
      )}

      {rides !== null && !error && tab === 'Earnings' && <EarningsView list={list} />}
    </Screen>
  );
}
