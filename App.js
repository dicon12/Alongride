import React from 'react';
import { Text, View, ActivityIndicator } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from './src/auth';
import DriverDashboardScreen from './src/screens/DriverDashboardScreen';
import DriverProfileScreen from './src/screens/DriverProfileScreen';
import { colors, mono } from './src/theme';
import HomeScreen from './src/screens/HomeScreen';
import SearchScreen from './src/screens/SearchScreen';
import BookingsScreen from './src/screens/BookingsScreen';
import AccountScreen from './src/screens/AccountScreen';
import RideDetailScreen from './src/screens/RideDetailScreen';
import LoginScreen from './src/screens/LoginScreen';
import RegisterScreen from './src/screens/RegisterScreen';
import PublishRideScreen from './src/screens/PublishRideScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const navTheme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, background: colors.paper, primary: colors.ink, card: colors.paper, text: colors.charcoal, border: colors.line },
};

const header = {
  headerStyle: { backgroundColor: colors.paper },
  headerShadowVisible: false,
  headerTintColor: colors.ink,
  headerTitleStyle: { fontWeight: '900', fontSize: 20, color: colors.ink },
};

const icons = { Home: '⌂', 'Find a ride': '⌕', Dashboard: '▦', Bookings: '☰', Account: '☺' };

function Tabs() {
  const { user } = useAuth();
  return (
    <Tab.Navigator
      initialRouteName={user && user.role === 'driver' ? 'Dashboard' : 'Home'}
      screenOptions={({ route }) => ({
        ...header,
        tabBarActiveTintColor: colors.ink,
        tabBarActiveBackgroundColor: 'transparent',
        tabBarInactiveTintColor: '#5b6470',
        tabBarStyle: { backgroundColor: colors.white, borderTopColor: colors.line, minHeight: 64, paddingTop: 6, paddingBottom: 8 },
        tabBarLabelStyle: { fontSize: 12, fontWeight: '700' },
        tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 18 }}>{icons[route.name]}</Text>,
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} options={{ title: 'Along Ride' }} />
      <Tab.Screen name="Find a ride" component={SearchScreen} />
      {user && user.role === 'driver' && <Tab.Screen name="Dashboard" component={DriverDashboardScreen} options={{ title: 'Driver dashboard' }} />}
      <Tab.Screen name="Bookings" component={BookingsScreen} />
      <Tab.Screen name="Account" component={AccountScreen} />
    </Tab.Navigator>
  );
}

function Root() {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center', gap: 16 }}>
        <Text style={{ color: colors.ochre, fontFamily: mono, fontWeight: '700', letterSpacing: 3, fontSize: 18 }}>ALONG RIDE</Text>
        <ActivityIndicator color={colors.ochre} accessibilityLabel="Loading" />
      </View>
    );
  }
  // Signed out: the role picker is the only screen. Signing in swaps in the app.
  return (
    <NavigationContainer theme={navTheme}>
      <Stack.Navigator screenOptions={header}>
        {!user ? (
          <>
            <Stack.Screen name="Login" component={LoginScreen} options={{ title: 'Along Ride', headerShown: false }} />
            <Stack.Screen name="Register" component={RegisterScreen} options={{ headerShown: false }} />
          </>
        ) : (
          <>
            <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
            <Stack.Screen name="RideDetail" component={RideDetailScreen} options={{ title: 'Ride' }} />
            <Stack.Screen name="DriverProfile" component={DriverProfileScreen} options={{ title: 'Car details' }} />
            <Stack.Screen name="PublishRide" component={PublishRideScreen} options={{ title: 'Publish a ride' }} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <Root />
      </AuthProvider>
      <StatusBar style="dark" />
    </SafeAreaProvider>
  );
}
