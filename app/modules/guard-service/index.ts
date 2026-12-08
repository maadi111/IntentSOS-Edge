import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo-modules-core';

type Native = {
  start(title: string, text: string): boolean; stop(): void; isRunning(): boolean;
  alertNow(title: string, text: string): void; clearAlert(): void;
  ignoresBatteryOptimizations(): boolean; openBatterySettings(): void;
};

// Android only, and only in a build that contains this module (not Expo Go, not web).
const native: Native | null = Platform.OS === 'android' ? requireOptionalNativeModule<Native>('GuardService') : null;

export const Background = {
  available: native !== null,
  start: (title: string, text: string) => { try { return native?.start(title, text) ?? false; } catch { return false; } },
  stop: () => { try { native?.stop(); } catch { /* not running */ } },
  isRunning: () => { try { return native?.isRunning() ?? false; } catch { return false; } },
  alertNow: (title: string, text: string) => { try { native?.alertNow(title, text); } catch { /* best effort */ } },
  clearAlert: () => { try { native?.clearAlert(); } catch { /* best effort */ } },
  ignoresBatteryOptimizations: () => { try { return native?.ignoresBatteryOptimizations() ?? true; } catch { return true; } },
  openBatterySettings: () => { try { native?.openBatterySettings(); } catch { /* best effort */ } },
};
