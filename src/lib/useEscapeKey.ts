import { useEffect, useRef } from 'react';

/**
 * Chama `onEscape` quando a tecla Esc é pressionada (listener na janela).
 * Use em modais, gavetas e painéis. `enabled=false` desliga o atalho.
 * Com `preventDefault`, também cancela a ação padrão do navegador.
 */
export function useEscapeKey(
  onEscape: () => void,
  enabled = true,
  options: { preventDefault?: boolean } = {}
): void {
  const handlerRef = useRef(onEscape);
  handlerRef.current = onEscape;
  const preventDefault = options.preventDefault === true;

  useEffect(() => {
    if (!enabled) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (preventDefault) e.preventDefault();
      handlerRef.current();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [enabled, preventDefault]);
}
