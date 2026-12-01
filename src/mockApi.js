// Frontend-only data layer: everything lives on the device (AsyncStorage).
// Used automatically when EXPO_PUBLIC_API_BASE_URL is not set. Demo only:
// passwords are stored in plain text on the device and there is no real security.
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'alongride.mockdb.v1';
let db = null;
let currentUserId = null;

const uid = (p) => `${p}_${Math.random().toString(36).slice(2, 9)}`;
const fail = (message, status = 400) => { const e = new Error(message); e.status = status; return e; };
const delay = () => new Promise((r) => setTimeout(r, 150));

function seed() {
  const at = (h, m = 0, d = 0) => {
    const t = new Date(); t.setDate(t.getDate() + d); t.setHours(h, m, 0, 0);
    if (t < new Date()) t.setDate(t.getDate() + 1);
    return t.toISOString();
  };
  const r = (origin, destination, h, m, seats, fare, driverName, womenOnly = false) => ({
    id: uid('ride'), driverId: 'seed', driverName, origin, destination,
    departureTime: at(h, m), seats, seatsLeft: seats, fare, womenOnly, status: 'active',
  });
  return {
    users: [],
    bookings: [],
    rides: [
      r('Gwarinpa', 'Central Area', 7, 30, 3, 1500, 'Chidi O.'),
      r('Kubwa', 'Wuse 2', 7, 45, 2, 1800, 'Amina Y.', true),
      r('Lugbe', 'Maitama', 8, 10, 3, 1200, 'Tunde A.'),
      r('Jabi', 'Garki', 8, 30, 2, 1000, 'Ngozi E.'),
      r('Utako', 'Asokoro', 17, 15, 3, 900, 'Musa B.'),
    ],
  };
}

async function load() {
  if (db) return db;
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) db = JSON.parse(raw);
  } catch (e) { /* ignore */ }
  if (!db) db = seed();
  return db;
}
async function save() {
  try { await AsyncStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* ignore */ }
}

const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role, profile: u.profile || {} });
const shapeRide = (r) => ({ ...r, driver: { name: r.driverName } });

async function me() {
  await load();
  const u = db.users.find((x) => x.id === currentUserId);
  if (!u) throw fail('Please log in first.', 401);
  return u;
}

export function setMockUser(id) { currentUserId = id; }

export const mock = {
  async register({ name, email, password, role }) {
    await load(); await delay();
    const em = String(email).trim().toLowerCase();
    if (db.users.some((u) => u.email === em)) throw fail('An account with this email already exists.', 409);
    const u = { id: uid('user'), name, email: em, password, role: role || 'passenger' };
    db.users.push(u); await save();
    return { token: u.id, user: publicUser(u) };
  },
  // Demo mode: passwords are not verified, only that the account exists.
  async login(email) {
    await load(); await delay();
    const u = db.users.find((x) => x.email === String(email).trim().toLowerCase());
    if (!u) throw fail('No account found for that email. Create one below.', 404);
    return { token: u.id, user: publicUser(u) };
  },
  // Passwordless demo entry: reuse (or create) a guest account for this name + role.
  async guestLogin(name, role) {
    await load(); await delay();
    const clean = String(name || '').trim() || (role === 'driver' ? 'Demo Driver' : 'Demo Passenger');
    const slug = clean.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const email = `${slug}-${role}@guest.local`;
    let u = db.users.find((x) => x.email === email);
    if (!u) { u = { id: uid('user'), name: clean, email, password: '', role }; db.users.push(u); await save(); }
    return { token: u.id, user: publicUser(u) };
  },
  async googleLogin() {
    throw fail('Google sign-in needs a server. Use email sign-up in this offline demo.');
  },
  async searchRides({ origin, destination, date }) {
    await load(); await delay();
    return db.rides
      .filter((r) => r.status === 'active')
      .filter((r) => !origin || r.origin === origin)
      .filter((r) => !destination || r.destination === destination)
      .filter((r) => {
        if (!date) return true;
        const d = new Date(r.departureTime);
        const ymd = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        return ymd === date.trim();
      })
      .sort((a, b) => a.departureTime.localeCompare(b.departureTime))
      .map(shapeRide);
  },
  async getRide(id) {
    await load();
    const r = db.rides.find((x) => x.id === id);
    if (!r) throw fail('Ride not found.', 404);
    return shapeRide(r);
  },
  async bookRide(rideId, seats = 1) {
    const u = await me(); await delay();
    const r = db.rides.find((x) => x.id === rideId);
    if (!r || r.status !== 'active') throw fail('This ride is no longer available.', 404);
    if (new Date(r.departureTime) < new Date(Date.now() - 3600000)) throw fail('This ride has already left.', 409);
    if (r.driverId === u.id) throw fail("You can't book your own ride.");
    if (db.bookings.some((b) => b.rideId === rideId && b.userId === u.id && b.status === 'booked')) {
      throw fail('You already booked this ride.', 409);
    }
    if (r.seatsLeft < seats) throw fail('Not enough seats left.', 409);
    r.seatsLeft -= seats;
    const b = {
      id: uid('bk'), rideId, userId: u.id, passengerName: u.name, seats, status: 'booked',
      pin: String(Math.floor(1000 + Math.random() * 9000)),
    };
    db.bookings.push(b); await save();
    return { booking: b };
  },
  async myBookings() {
    const u = await me(); await delay();
    return db.bookings.filter((b) => b.userId === u.id).reverse()
      .map((b) => ({ ...b, ride: shapeRide(db.rides.find((r) => r.id === b.rideId) || {}) }));
  },
  async cancelBooking(id) {
    const u = await me(); await delay();
    const b = db.bookings.find((x) => x.id === id && x.userId === u.id);
    if (!b) throw fail('Booking not found.', 404);
    if (b.status === 'booked') {
      b.status = 'cancelled';
      const r = db.rides.find((x) => x.id === b.rideId);
      if (r) r.seatsLeft = Math.min(r.seats, r.seatsLeft + b.seats);
      await save();
    }
    return { booking: b };
  },
  async publishRide(p) {
    const u = await me(); await delay();
    if (u.role !== 'driver') throw fail('Only driver accounts can publish rides.', 403);
    const r = {
      id: uid('ride'), driverId: u.id, driverName: u.name, origin: p.origin, destination: p.destination,
      departureTime: p.departureTime, seats: p.seats, seatsLeft: p.seats, fare: p.fare,
      womenOnly: !!p.womenOnly, status: 'active',
    };
    db.rides.push(r); await save();
    return { ride: shapeRide(r) };
  },
  async myRides() {
    const u = await me(); await delay();
    return db.rides.filter((r) => r.driverId === u.id).sort((a, b) => a.departureTime.localeCompare(b.departureTime))
      .map((r) => ({ ...shapeRide(r), bookings: db.bookings.filter((b) => b.rideId === r.id && b.status !== 'cancelled') }));
  },
  // Driver actions
  async verifyPin(rideId, pin) {
    const u = await me(); await delay();
    const r = db.rides.find((x) => x.id === rideId && x.driverId === u.id);
    if (!r) throw fail('Ride not found.', 404);
    const b = db.bookings.find((x) => x.rideId === rideId && x.status === 'booked' && x.pin === String(pin).trim());
    if (!b) throw fail('No waiting passenger has that PIN.', 404);
    b.status = 'boarded'; await save();
    return { booking: b };
  },
  async cancelRide(rideId) {
    const u = await me(); await delay();
    const r = db.rides.find((x) => x.id === rideId && x.driverId === u.id);
    if (!r) throw fail('Ride not found.', 404);
    r.status = 'cancelled';
    db.bookings.filter((b) => b.rideId === rideId && b.status === 'booked').forEach((b) => { b.status = 'cancelled'; });
    await save();
    return { ride: shapeRide(r) };
  },
  async updateProfile(profile) {
    const u = await me(); await delay();
    u.profile = { ...(u.profile || {}), ...profile };
    await save();
    return { user: publicUser(u) };
  },
  async startRide(rideId) {
    const u = await me(); await delay();
    const r = db.rides.find((x) => x.id === rideId && x.driverId === u.id);
    if (!r || r.status !== 'active') throw fail('Ride cannot be started.', 409);
    r.status = 'in_progress'; await save();
    return { ride: shapeRide(r) };
  },
  async completeRide(rideId) {
    const u = await me(); await delay();
    const r = db.rides.find((x) => x.id === rideId && x.driverId === u.id);
    if (!r || (r.status !== 'in_progress' && r.status !== 'active')) throw fail('Ride cannot be completed.', 409);
    r.status = 'completed';
    db.bookings.filter((b) => b.rideId === rideId).forEach((b) => {
      if (b.status === 'boarded') b.status = 'completed';
      else if (b.status === 'booked') b.status = 'no_show';
    });
    await save();
    return { ride: shapeRide(r) };
  },
  async repeatRide(rideId, daysAhead = 1) {
    const u = await me(); await delay();
    const r = db.rides.find((x) => x.id === rideId && x.driverId === u.id);
    if (!r) throw fail('Ride not found.', 404);
    const d = new Date(r.departureTime); d.setDate(d.getDate() + daysAhead);
    while (d < new Date()) d.setDate(d.getDate() + 1);
    const copy = { ...r, id: uid('ride'), departureTime: d.toISOString(), seatsLeft: r.seats, status: 'active' };
    db.rides.push(copy); await save();
    return { ride: shapeRide(copy) };
  },
};
