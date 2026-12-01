import React from 'react';
import { View, Text } from 'react-native';
import { Screen, Button, DepartureBoard, Card } from '../components';
import { colors } from '../theme';

const sample = [
  { id: 's1', origin: 'Gwarinpa', destination: 'Central Area', time: '07:30', seatsLeft: 3 },
  { id: 's2', origin: 'Kubwa', destination: 'Wuse 2', time: '07:45', seatsLeft: 1, womenOnly: true },
  { id: 's3', origin: 'Lugbe', destination: 'Maitama', time: '08:10', seatsLeft: 2 },
];

const modules = [
  { name: 'Ride Sharing', desc: 'Share a seat with a neighbour heading your way.', done: true },
  { name: 'Daily Commute', desc: 'Recurring weekday rides with the same people.' },
  { name: 'Women-Only Network', desc: 'Rides offered and booked only by women.' },
  { name: 'Parcel Along', desc: 'Send a parcel with a driver already going there.' },
];

export default function HomeScreen({ navigation }) {
  return (
    <Screen>
      <View style={{ gap: 8, marginTop: 4 }}>
        <Text style={{ color: colors.ochreDark, fontWeight: '800', letterSpacing: 1.5, fontSize: 12 }}>ABUJA · NEIGHBOURHOOD RIDES</Text>
        <Text accessibilityRole="header" style={{ fontSize: 38, lineHeight: 42, fontWeight: '900', color: colors.ink, letterSpacing: -1 }}>
          {'Going the\nsame way?'}
        </Text>
        <Text style={{ fontSize: 17, lineHeight: 24, color: colors.charcoal, opacity: 0.8 }}>
          Share the ride with neighbours across Abuja and split the cost.
        </Text>
      </View>
      <DepartureBoard rides={sample} status="sample" />
      <View style={{ gap: 10 }}>
        <Button title="Find a ride" onPress={() => navigation.navigate('Find a ride')} />
        <Button title="Publish a ride" variant="secondary" onPress={() => navigation.navigate('PublishRide')} />
      </View>
      <Text accessibilityRole="header" style={{ fontSize: 22, fontWeight: '900', color: colors.ink, marginTop: 12, letterSpacing: -0.3 }}>
        What's on Along Ride
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        {modules.map((m) => (
          <Card
            key={m.name}
            style={{ flexGrow: 1, flexBasis: 240, opacity: m.done ? 1 : 0.85 }}
          >
            <View accessible accessibilityLabel={`${m.name}. ${m.desc} ${m.done ? 'Available now.' : 'Coming soon.'}`} style={{ gap: 6 }}>
              <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: m.done ? colors.ink : colors.line, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: m.done ? colors.ochre : colors.indigo, fontWeight: '900' }}>{m.name[0]}</Text>
              </View>
              <Text style={{ fontSize: 17, fontWeight: '800', color: colors.ink }}>{m.name}</Text>
              <Text style={{ color: colors.charcoal, opacity: 0.8 }}>{m.desc}</Text>
              <Text style={{ color: colors.indigo, fontWeight: '700', fontSize: 12, letterSpacing: 0.5 }}>{m.done ? 'AVAILABLE NOW' : 'COMING SOON'}</Text>
            </View>
          </Card>
        ))}
      </View>
      <Text style={{ color: colors.charcoal, opacity: 0.7, fontSize: 13 }}>
        Note: only Ride Sharing is implemented in this app so far.
      </Text>
    </Screen>
  );
}
