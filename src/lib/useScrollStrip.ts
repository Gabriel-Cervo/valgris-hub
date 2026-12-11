import { useEffect, useRef } from 'react';

/**
 * Faixa de abas que rola na horizontal (celular): esmaece a borda onde há mais abas
 * escondidas (`data-fade-start` / `data-fade-end`, ver `.scroll-strip` no theme.css)
 * e traz a aba ativa para a vista quando ela muda.
 */
export function useScrollStrip<T extends HTMLElement>(activeKey: unknown) {
  const ref = useRef<T>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      el.dataset.fadeStart = String(el.scrollLeft > 2);
      el.dataset.fadeEnd = String(el.scrollLeft + el.clientWidth < el.scrollWidth - 2);
    };
    update();
    el.addEventListener('scroll', update, { passive: true });
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null;
    observer?.observe(el);
    return () => {
      el.removeEventListener('scroll', update);
      observer?.disconnect();
    };
  }, []);

  useEffect(() => {
    const el = ref.current;
    const active = el?.querySelector<HTMLElement>(
      '[aria-selected="true"], [aria-current="true"], [aria-current="page"]'
    );
    if (!el || !active) return;
    // Só rola a faixa (nunca a página): ajusta scrollLeft à mão em vez de scrollIntoView
    const strip = el.getBoundingClientRect();
    const tab = active.getBoundingClientRect();
    if (tab.left < strip.left) el.scrollLeft -= strip.left - tab.left + 24;
    else if (tab.right > strip.right) el.scrollLeft += tab.right - strip.right + 24;
  }, [activeKey]);

  return ref;
}
