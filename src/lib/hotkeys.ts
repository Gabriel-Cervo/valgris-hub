import { useEffect, useRef } from 'react';
import type { AppTab } from '../types';

/** Atalho não dispara enquanto se digita, nem com um modal aberto por cima. */
export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

function hasOpenDialog(): boolean {
  return Boolean(document.querySelector('[role="dialog"][aria-modal="true"], dialog[open]'));
}

export type HotkeyMap = Record<string, (event: KeyboardEvent) => void>;

/**
 * Registra atalhos de tecla única. A chave do mapa é `event.key` (`'/'`, `'n'`, `'+'`)
 * ou `alt+<dígito>` (usa `event.code`, porque no Mac Option+1 vira outro caractere).
 */
export function useHotkeys(map: HotkeyMap, enabled = true): void {
  const mapRef = useRef(map);
  mapRef.current = map;

  useEffect(() => {
    if (!enabled) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey) return;
      if (isTypingTarget(event.target) || hasOpenDialog()) return;
      const digit = /^Digit(\d)$/.exec(event.code)?.[1];
      const key = event.altKey ? (digit ? `alt+${digit}` : null) : event.key.toLowerCase();
      if (!key) return;
      const handler = mapRef.current[key];
      if (!handler) return;
      event.preventDefault();
      handler(event);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [enabled]);
}

// --- Aba e ficha no endereço (?aba=cartas&ficha=pj-louis): F5 e "voltar" não perdem o lugar ---

const TAB_SLUGS: Record<AppTab, string> = {
  sheets: 'fichas',
  cards: 'cartas',
  castle: 'castelo',
  hexcrawl: 'mapa',
  dm: 'escudo',
};

export function tabFromUrl(search: string = window.location.search): AppTab | null {
  const slug = new URLSearchParams(search).get('aba');
  const entry = Object.entries(TAB_SLUGS).find(([, value]) => value === slug);
  return entry ? (entry[0] as AppTab) : null;
}

export function sheetFromUrl(search: string = window.location.search): string | null {
  return new URLSearchParams(search).get('ficha');
}

/** Atualiza um parâmetro sem recarregar nem empilhar histórico a cada clique. */
export function setUrlParam(name: 'aba' | 'ficha' | 'escudo', value: string | null): void {
  const url = new URL(window.location.href);
  if (value) url.searchParams.set(name, value);
  else url.searchParams.delete(name);
  if (url.toString() !== window.location.href) {
    history.replaceState(history.state, '', url.toString());
  }
}

export const SELECT_SHEET_EVENT = 'valgris:select-sheet';

/** Pede à aba Fichas para abrir uma ficha (funciona mesmo com a aba já aberta). */
export function requestSheetSelection(sheetId: string): void {
  setUrlParam('ficha', sheetId);
  window.dispatchEvent(new CustomEvent<string>(SELECT_SHEET_EVENT, { detail: sheetId }));
}

export function setTabInUrl(tab: AppTab): void {
  setUrlParam('aba', tab === 'sheets' ? null : TAB_SLUGS[tab]);
}

export const TAB_ORDER: readonly AppTab[] = ['sheets', 'cards', 'castle', 'hexcrawl', 'dm'];

/** Abas só do Mestre: as Ferramentas (antigo Escudo DM) e o baralho inteiro de Cartas (jogadores veem só as cartas da ficha). */
export const DM_ONLY_TABS: readonly AppTab[] = ['cards', 'dm'];

export function isDmOnlyTab(tab: AppTab): boolean {
  return DM_ONLY_TABS.includes(tab);
}

// --- Sub-aba do Escudo no endereço (?aba=escudo&escudo=improviso) e pedido de qualquer lugar do app ---

export const DM_SUBTAB_SLUGS: Record<string, string> = {
  encounter: 'encontro',
  threats: 'ameacas',
  challenges: 'desafios',
  improv: 'improviso',
  npcs: 'npcs',
  timeline: 'linha-do-tempo',
};

export const DM_SUBTAB_EVENT = 'valgris:dm-subtab';
/** Avisado pelas Ferramentas sempre que a sub-aba visível muda (o menu lateral marca o Improviso). */
export const DM_SUBTAB_CHANGED_EVENT = 'valgris:dm-subtab-changed';

export function dmSubTabFromUrl(
  search: string = typeof window === 'undefined' ? '' : window.location.search
): string | null {
  const slug = new URLSearchParams(search).get('escudo');
  const entry = Object.entries(DM_SUBTAB_SLUGS).find(([, value]) => value === slug);
  return entry ? entry[0] : null;
}

/** Pede ao Escudo para abrir uma sub-aba (funciona com o Escudo ainda não montado). */
export function requestDmSubTab(sub: string): void {
  const slug = DM_SUBTAB_SLUGS[sub];
  if (!slug) return;
  setUrlParam('escudo', slug);
  window.dispatchEvent(new CustomEvent<string>(DM_SUBTAB_EVENT, { detail: sub }));
}
