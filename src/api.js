import { Platform } from 'react-native';
import { mock, setMockUser } from './mockApi';

// No EXPO_PUBLIC_API_BASE_URL => frontend-only mode (data stored on the device).
export const USE_MOCK = !process.env.EXPO_PUBLIC_API_BASE_URL;

const BASE_URL = (
  process.env.EXPO_PUBLIC_API_BASE_URL ||
  (Platform.OS === 'android' ? 'http://10.0.2.2:4000' : 'http://localhost:4000')
).replace(/\/$/, '');

let authToken = null;
export function setToken(t) { authToken = t; setMockUser(t); }

async function request(path, { method = 'GET', body, query } = {}) {
  let url = BASE_URL + path;
  if (query) {
    const qs = Object.entries(query)
      .filter(([, v]) => v !== undefined && v !== null && v !== '')
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
      .join('&');
    if (qs) url += '?' + qs;
  }
  let res;
  try {
    res = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (e) {
    const err = new Error("Can't reach the server. Check your connection and that the Along Ride API is running.");
    err.network = true;
    throw err;
  }
  let data = null;
  try { data = await res.json(); } catch (e) { /* empty body */ }
  if (!res.ok) {
    const err = new Error((data && (data.error || data.message)) || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

// Only the /api/bookings paths are confirmed. All others below are ASSUMED:
// /api/auth/register, /api/auth/login, /api/auth/google, /api/rides/search, /api/rides/:id,
// /api/rides (POST), /api/rides/mine, /api/rides/:id/verify-pin (POST), /api/rides/:id/cancel (PATCH),
// /api/drivers/profile (PUT), /api/rides/:id/start|complete (PATCH), /api/rides/:id/repeat (POST).
// Response shapes are normalised leniently. Without a base URL, ./mockApi is used instead.
const real = {
  register: (payload) => request('/api/auth/register', { method: 'POST', body: payload }),
  login: (email, password) => request('/api/auth/login', { method: 'POST', body: { email, password } }),
  googleLogin: (idToken, role) => request('/api/auth/google', { method: 'POST', body: { idToken, role } }),
  searchRides: ({ origin, destination, date }) => request('/api/rides/search', { query: { origin, destination, date } }).then(list),
  getRide: (id) => request(`/api/rides/${encodeURIComponent(id)}`).then((r) => normalizeRide(r.ride || r)),
  bookRide: (rideId, seats = 1) => request('/api/bookings', { method: 'POST', body: { rideId, seats } }),
  myBookings: () => request('/api/bookings/mine').then((d) => (Array.isArray(d) ? d : d.bookings || [])),
  cancelBooking: (id) => request(`/api/bookings/${encodeURIComponent(id)}/cancel`, { method: 'PATCH' }),
  publishRide: (payload) => request('/api/rides', { method: 'POST', body: payload }),
  myRides: () => request('/api/rides/mine').then(list),
  verifyPin: (rideId, pin) => request(`/api/rides/${encodeURIComponent(rideId)}/verify-pin`, { method: 'POST', body: { pin } }),
  cancelRide: (rideId) => request(`/api/rides/${encodeURIComponent(rideId)}/cancel`, { method: 'PATCH' }),
  // ASSUMED driver endpoints:
  updateProfile: (profile) => request('/api/drivers/profile', { method: 'PUT', body: profile }),
  startRide: (id) => request(`/api/rides/${encodeURIComponent(id)}/start`, { method: 'PATCH' }),
  completeRide: (id) => request(`/api/rides/${encodeURIComponent(id)}/complete`, { method: 'PATCH' }),
  repeatRide: (id, daysAhead) => request(`/api/rides/${encodeURIComponent(id)}/repeat`, { method: 'POST', body: { daysAhead } }),
};
const impl = USE_MOCK ? {
  ...mock,
  searchRides: (q) => mock.searchRides(q).then(list),
  getRide: (id) => mock.getRide(id).then(normalizeRide),
  myRides: () => mock.myRides().then(list),
} : real;

export const register = (p) => impl.register(p);
export const login = (e, p) => impl.login(e, p);
// Passwordless "pick a role" entry. Offline: guest account on the device. With a server
// (ASSUMED): registers a throwaway guest account.
export const guestLogin = (name, role) => (USE_MOCK ? mock.guestLogin(name, role) : real.register({
  name: name || `Guest ${role}`, role,
  email: `guest-${Date.now()}-${Math.random().toString(36).slice(2, 6)}@guest.local`,
  password: Math.random().toString(36).slice(2) + Date.now(),
}));
export const googleLogin = (t, r) => impl.googleLogin(t, r);
export const searchRides = (q) => impl.searchRides(q);
export const getRide = (id) => impl.getRide(id);
export const bookRide = (id, s) => impl.bookRide(id, s);
export const myBookings = () => impl.myBookings();
export const cancelBooking = (id) => impl.cancelBooking(id);
export const publishRide = (p) => impl.publishRide(p);
export const myRides = () => impl.myRides();
export const verifyPin = (id, pin) => impl.verifyPin(id, pin);
export const cancelRide = (id) => impl.cancelRide(id);
export const updateProfile = (p) => impl.updateProfile(p);
export const startRide = (id) => impl.startRide(id);
export const completeRide = (id) => impl.completeRide(id);
export const repeatRide = (id, d) => impl.repeatRide(id, d);

function list(d) {
  const arr = Array.isArray(d) ? d : d.rides || [];
  return arr.map(normalizeRide);
}

export function normalizeRide(r) {
  const time = r.departureTime || r.departAt || r.time || r.date;
  return {
    ...r,
    id: r.id || r._id,
    origin: r.origin,
    destination: r.destination,
    time,
    seatsLeft: r.seatsLeft ?? r.seatsAvailable ?? r.seats,
    fare: r.fare ?? r.price,
    womenOnly: !!(r.womenOnly || r.visibility === 'women-only'),
    driverName: (r.driver && (r.driver.name || r.driver.fullName)) || r.driverName,
  };
}

export function formatTime(t) {
  if (!t) return '--:--';
  const d = new Date(t);
  if (isNaN(d)) return String(t).slice(0, 5);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
}
