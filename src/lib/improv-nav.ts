/** Pedido de "abrir o Improviso" vindo de outros pontos do app (gaveta Mais, Cmd+K, mapa). */
import { requestDmSubTab } from './hotkeys';

export type ImprovSectionId = 'tabelas' | 'npc' | 'lugar' | 'segredos' | 'relogios' | 'viagem' | 'espolio' | 'recap' | 'atividade';

export interface ImprovNavRequest {
  section: ImprovSectionId;
  /** Tabela a abrir já rolada (só em `tabelas`) */
  tableId?: string;
}

export const IMPROV_NAV_EVENT = 'valgris:improv-nav';
const KEY = 'valgris-hub:improv-nav:v1';

export function requestImprov(request: ImprovNavRequest = { section: 'tabelas' }): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(request));
  } catch {
    // storage indisponível: o evento abaixo ainda funciona com o Escudo montado
  }
  requestDmSubTab('improv');
  window.dispatchEvent(new CustomEvent<ImprovNavRequest>(IMPROV_NAV_EVENT, { detail: request }));
}

/** Lê e apaga o pedido guardado (usado ao montar a aba, quando o evento passou antes). */
export function consumeImprovRequest(): ImprovNavRequest | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    sessionStorage.removeItem(KEY);
    return JSON.parse(raw) as ImprovNavRequest;
  } catch {
    return null;
  }
}
