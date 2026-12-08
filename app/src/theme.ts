import { Platform } from 'react-native';

export const colors = {
  bg: '#F4F2EE',
  card: '#FFFFFF',
  ink: '#1C1C1E',
  sub: '#6C6C70',
  line: '#E3E0DA',
  red: '#D2352A',
  redSoft: '#FBE9E7',
  green: '#2E7D52',
};

// System UI font: SF on iOS, Roboto on Android, the OS font on web.
export const fontFamily = Platform.select({
  web: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", system-ui, sans-serif',
  default: undefined,
});

export const radius = { card: 22, button: 18, pill: 999 };
