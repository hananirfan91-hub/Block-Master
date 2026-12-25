import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

const IS_NATIVE = Capacitor.isNativePlatform();

class HapticsManager {
  private enabled = true;

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  light(): void {
    if (!this.enabled) return;
    if (IS_NATIVE) {
      Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
      return;
    }
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(12);
      } catch {
        // Ignore unsupported vibration API
      }
    }
  }

  medium(): void {
    if (!this.enabled) return;
    if (IS_NATIVE) {
      Haptics.impact({ style: ImpactStyle.Medium }).catch(() => {});
      return;
    }
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(24);
      } catch {
        // Ignore unsupported vibration API
      }
    }
  }

  success(): void {
    if (!this.enabled) return;
    if (IS_NATIVE) {
      Haptics.notification({ type: NotificationType.Success }).catch(() => {});
      return;
    }
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate([18, 30, 28]);
      } catch {
        // Ignore unsupported vibration API
      }
    }
  }

  error(): void {
    if (!this.enabled) return;
    if (IS_NATIVE) {
      Haptics.notification({ type: NotificationType.Error }).catch(() => {});
      return;
    }
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate([30, 30, 30]);
      } catch {
        // Ignore unsupported vibration API
      }
    }
  }
}

export const hapticsManager = new HapticsManager();
