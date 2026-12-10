import { useCallback, useEffect, useRef, useState } from 'react';

const STORAGE_KEY = 'valgris-hub:wake-lock';

interface WakeLockSentinelLike {
  release: () => Promise<void>;
  addEventListener: (type: 'release', listener: () => void) => void;
}

interface NavigatorWithWakeLock {
  wakeLock?: { request: (type: 'screen') => Promise<WakeLockSentinelLike> };
}

export const isWakeLockSupported = (): boolean =>
  typeof navigator !== 'undefined' && 'wakeLock' in navigator;

function readPreference(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) !== 'off';
  } catch {
    return true;
  }
}

/**
 * Mantém a tela do celular acesa enquanto `active` (ficha ou escudo abertos) e a preferência estiver ligada.
 * O navegador solta o bloqueio quando a aba some; ele é pedido de novo quando a aba volta.
 */
export function useWakeLock(active: boolean): {
  supported: boolean;
  enabled: boolean;
  holding: boolean;
  toggle: () => void;
} {
  const supported = isWakeLockSupported();
  const [enabled, setEnabled] = useState<boolean>(readPreference);
  const [holding, setHolding] = useState(false);
  const sentinelRef = useRef<WakeLockSentinelLike | null>(null);

  useEffect(() => {
    if (!supported || !enabled || !active) return;
    let cancelled = false;

    const acquire = async () => {
      if (document.visibilityState !== 'visible' || sentinelRef.current) return;
      try {
        const sentinel = await (navigator as NavigatorWithWakeLock).wakeLock!.request('screen');
        if (cancelled) {
          void sentinel.release();
          return;
        }
        sentinelRef.current = sentinel;
        setHolding(true);
        sentinel.addEventListener('release', () => {
          sentinelRef.current = null;
          setHolding(false);
        });
      } catch {
        // Bateria fraca ou permissão negada: segue sem bloqueio
        setHolding(false);
      }
    };

    void acquire();
    const onVisibility = () => void acquire();
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisibility);
      const sentinel = sentinelRef.current;
      sentinelRef.current = null;
      setHolding(false);
      void sentinel?.release();
    };
  }, [supported, enabled, active]);

  const toggle = useCallback(() => {
    setEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(STORAGE_KEY, next ? 'on' : 'off');
      } catch {
        // Ignora storage indisponível
      }
      return next;
    });
  }, []);

  return { supported, enabled, holding, toggle };
}
