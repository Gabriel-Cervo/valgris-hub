import { useSyncExternalStore } from 'react';

// Mesmo limite da navegação lateral do AppShell (md).
const desktop = typeof window === 'undefined' ? null : window.matchMedia('(min-width: 768px)');

function subscribe(onChange: () => void) {
  desktop?.addEventListener('change', onChange);
  return () => desktop?.removeEventListener('change', onChange);
}

export function useDesktopSheet() {
  return useSyncExternalStore(subscribe, () => desktop?.matches ?? false, () => false);
}
