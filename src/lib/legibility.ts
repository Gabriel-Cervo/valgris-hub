/** Preferências de legibilidade, guardadas por aparelho. Os valores moram em `theme.css`. */
import { readJson, writeJson } from './storage';

export const TEXT_SIZES = [
  { id: 'padrao', label: 'Padrão' },
  { id: 'grande', label: 'Grande' },
  { id: 'maior', label: 'Maior' },
] as const;

export const CONTRASTS = [
  { id: 'padrao', label: 'Padrão' },
  { id: 'alto', label: 'Alto' },
] as const;

export type TextSize = (typeof TEXT_SIZES)[number]['id'];
export type Contrast = (typeof CONTRASTS)[number]['id'];

export interface Legibility {
  texto: TextSize;
  contraste: Contrast;
}

export const LEGIBILITY_KEY = 'valgris-hub:legibilidade:v1';
export const DEFAULT_LEGIBILITY: Legibility = { texto: 'padrao', contraste: 'padrao' };

/** Aceita qualquer coisa vinda do armazenamento e devolve uma preferência válida. */
export function parseLegibility(raw: unknown): Legibility {
  const value = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof Legibility, unknown>>;
  return {
    texto: TEXT_SIZES.find((o) => o.id === value.texto)?.id ?? DEFAULT_LEGIBILITY.texto,
    contraste: CONTRASTS.find((o) => o.id === value.contraste)?.id ?? DEFAULT_LEGIBILITY.contraste,
  };
}

export function loadLegibility(): Legibility {
  return parseLegibility(readJson<unknown>(LEGIBILITY_KEY, null));
}

export function applyLegibility({ texto, contraste }: Legibility, root: HTMLElement = document.documentElement): void {
  root.dataset.texto = texto;
  root.dataset.contraste = contraste;
}

export function saveLegibility(value: Legibility): void {
  writeJson(LEGIBILITY_KEY, value);
  applyLegibility(value);
}
