import { Platform } from 'react-native';

export const colors = {
  ink: '#1B2A4A',
  indigo: '#2F4F7A',
  ochre: '#E0A526',
  ochreLight: '#F0C05E',
  ochreDark: '#B9820F',
  paper: '#F5F2E8',
  charcoal: '#16261F',
  trust: '#3B7A57', // safety / women-only / verification only
  alert: '#B2453A', // errors only
  line: '#DCD5C2',
  white: '#FFFFFF',
};

export const mono = Platform.select({ ios: 'Menlo', default: 'monospace' });
export const boardRadius = 16;
export const radius = { card: 16, input: 14 };
export const shadow = Platform.select({
  web: { boxShadow: '0 4px 16px rgba(27,42,74,0.08)' },
  default: { shadowColor: '#1B2A4A', shadowOpacity: 0.08, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 3 },
});

export const neighbourhoods = [
  'Asokoro', 'Central Area', 'Garki', 'Gwarinpa', 'Jabi', 'Kubwa',
  'Lokogoma', 'Lugbe', 'Maitama', 'Utako', 'Wuse', 'Wuse 2',
];
