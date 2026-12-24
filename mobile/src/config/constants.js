import { NativeModules, Platform } from 'react-native';

// --- LIVE / PRODUCTION API URL (Commented out for local dev; set via EAS env for builds) ---
// const LIVE_API_URL = process.env.EXPO_PUBLIC_API_URL || 'https://chemsept-backend-api.onrender.com/api/v1';

// --- LOCALHOST / LAN API URL (Active for local dev) ---
const FALLBACK_API_URL = 'http://192.168.5.119:5000/api/v1';

export const getDefaultApiUrl = () => {
  // Optional explicit env override (e.g. when EXPO_PUBLIC_API_URL is uncommented in mobile/.env)
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL;
  }

  try {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location?.hostname) {
      return `http://${window.location.hostname}:5000/api/v1`;
    }

    const scriptURL = NativeModules?.SourceCode?.getConstants?.()?.scriptURL || NativeModules?.SourceCode?.scriptURL;
    if (typeof scriptURL === 'string') {
      const match = scriptURL.match(/^https?:\/\/([^/:]+)(?::\d+)?\//);
      if (match?.[1] && match[1] !== 'localhost' && match[1] !== '127.0.0.1') {
        return `http://${match[1]}:5000/api/v1`;
      }
    }
  } catch {
    // Fall back to configured LAN IP
  }

  return FALLBACK_API_URL;
};

export const DEFAULT_API_URL = getDefaultApiUrl();

export const COLORS = {
  primary: '#071324',
  primaryNavy: '#0a192f',
  primaryDark: '#030a13',
  cyan: '#06b6d4',
  cyanLight: '#e0f2fe',
  emerald: '#10b981',
  emeraldLight: '#ecfdf5',
  rose: '#f43f5e',
  roseLight: '#fff1f2',
  amber: '#f59e0b',
  amberLight: '#fef3c7',
  slateDark: '#0f172a',
  slateText: '#334155',
  slateMuted: '#64748b',
  slateLight: '#f8fafc',
  border: '#e2e8f0',
  white: '#ffffff',
};
