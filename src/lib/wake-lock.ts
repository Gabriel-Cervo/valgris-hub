import { useCallback, useEffect, useRef, useState } from 'react';
import { readString, writeString } from './storage';

const WAKE_LOCK_KEY = 'valgris-hub:wake-lock:v1';

interface WakeLockSentinelLike {
  released?: boolean;
  release: () => Promise<void>;
  addEventListener?: (type: 'release', listener: () => void) => void;
  removeEventListener?: (type: 'release', listener: () => void) => void;
}

interface NavigatorWithWakeLock {
  wakeLock?: {
    request: (type: 'screen') => Promise<WakeLockSentinelLike>;
  };
}

export function isWakeLockSupported(): boolean {
  if (typeof navigator === 'undefined') return false;
  return Boolean((navigator as NavigatorWithWakeLock).wakeLock?.request);
}

export function readWakeLockPref(): boolean {
  return readString(WAKE_LOCK_KEY) === '1';
}

export function writeWakeLockPref(enabled: boolean): void {
  writeString(WAKE_LOCK_KEY, enabled ? '1' : '0');
}

export interface WakeLockState {
  supported: boolean;
  enabled: boolean;
  active: boolean;
  toggle: () => void;
  setEnabled: (next: boolean) => void;
}

/** Mantém a tela do celular/notebook ligada na mesa usando a Screen Wake Lock API. */
export function useWakeLock(): WakeLockState {
  const supported = isWakeLockSupported();
  const [enabled, setEnabledState] = useState<boolean>(() => supported && readWakeLockPref());
  const [active, setActive] = useState(false);
  const sentinelRef = useRef<WakeLockSentinelLike | null>(null);

  const release = useCallback(async () => {
    const current = sentinelRef.current;
    sentinelRef.current = null;
    setActive(false);
    if (current && !current.released) {
      try {
        await current.release();
      } catch {
        // Navegador já liberou o bloqueio
      }
    }
  }, []);

  const acquire = useCallback(async () => {
    if (!supported) return;
    const nav = navigator as NavigatorWithWakeLock;
    if (!nav.wakeLock?.request) return;
    try {
      const sentinel = await nav.wakeLock.request('screen');
      sentinelRef.current = sentinel;
      setActive(true);
      sentinel.addEventListener?.('release', () => {
        if (sentinelRef.current === sentinel) {
          sentinelRef.current = null;
          setActive(false);
        }
      });
    } catch {
      setActive(false);
    }
  }, [supported]);

  useEffect(() => {
    if (!supported || !enabled) {
      void release();
      return;
    }
    void acquire();
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void acquire();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      void release();
    };
  }, [supported, enabled, acquire, release]);

  const setEnabled = useCallback(
    (next: boolean) => {
      if (!supported) return;
      setEnabledState(next);
      writeWakeLockPref(next);
    },
    [supported]
  );

  const toggle = useCallback(() => {
    setEnabled(!enabled);
  }, [enabled, setEnabled]);

  return { supported, enabled, active, toggle, setEnabled };
}
