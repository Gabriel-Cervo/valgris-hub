import { clamp } from '../../lib/math';
import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Flame, Skull } from 'lucide-react';
import type { CharacterSheet } from '../../types';
import {
  VITAL_STATE_LABELS,
  getCharacterMonogram,
  getSheetActiveMarksCount,
  getSheetVitalState,
  profileAccent,
} from './sheet-utils';

export interface PartyVitalsBarProps {
  sheets: CharacterSheet[];
  activeSheetId: string;
  ownSheetId: string | null;
  isDmView: boolean;
  canSwitch?: boolean;
  variant?: 'sidebar' | 'mobile-only';
  collapsed?: boolean;
  onSelectSheet: (sheetId: string) => void;
}

const STATUS_DOT: Record<CharacterSheet['status'], string> = {
  ativo: 'bg-[#6bbd7a]',
  ferido: 'bg-z-app',
  moribundo: 'bg-z-app2',
  inativo: 'bg-z-empty',
};

const STATUS_LABELS: Record<CharacterSheet['status'], string> = {
  ativo: 'Ativo',
  ferido: 'Ferido',
  moribundo: 'Moribundo',
  inativo: 'Inativo',
};

function getShortName(sheet: CharacterSheet): string {
  return sheet.alias ? `${sheet.name.split(' ')[0]} (${sheet.alias})` : sheet.name;
}

function getRatioPercent(current: number, max: number): number {
  if (max <= 0) return 0;
  return clamp(Math.round((current / max) * 100), 0, 100);
}

function buildMarksTooltip(sheet: CharacterSheet): string {
  const parts: string[] = [];
  if (sheet.lesions.length > 0) {
    parts.push(`Lesões: ${sheet.lesions.map((l) => l.name).join(', ')}`);
  }
  if (sheet.traumas.length > 0) {
    parts.push(`Traumas: ${sheet.traumas.map((t) => t.name).join(', ')}`);
  }
  if (sheet.conditions.length > 0) {
    parts.push(`Condições: ${sheet.conditions.map((c) => c.name).join(', ')}`);
  }
  if (sheet.dreadDie) {
    parts.push(`Dado de Pavor: ${sheet.dreadDie}`);
  }
  return parts.join(' · ');
}

export const PartyVitalsBar: React.FC<PartyVitalsBarProps> = ({
  sheets,
  activeSheetId,
  ownSheetId,
  isDmView,
  canSwitch = true,
  variant = 'sidebar',
  collapsed = false,
  onSelectSheet,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  if (sheets.length === 0) return null;

  const activeSheet = sheets.find((s) => s.id === activeSheetId) ?? sheets[0];
  const activeVital = getSheetVitalState(activeSheet);
  const activeMarks = getSheetActiveMarksCount(activeSheet);
  const activeColor = profileAccent(activeSheet.profile);

  const handlePick = (sheetId: string) => {
    if (!canSwitch) return;
    onSelectSheet(sheetId);
    setMobileOpen(false);
  };

  const renderMemberButton = (sheet: CharacterSheet) => {
    const selected = sheet.id === activeSheet.id;
    const isOwnSheet = ownSheetId === sheet.id && !isDmView;
    const vitalState = getSheetVitalState(sheet);
    const marksCount = getSheetActiveMarksCount(sheet);
    const pvPct = getRatioPercent(sheet.pv.current, sheet.pv.max);
    const pdPct = getRatioPercent(sheet.pd.current, sheet.pd.max);
    const marksTooltip = buildMarksTooltip(sheet);
    const shortName = getShortName(sheet);
    const pcColor = profileAccent(sheet.profile);
    const title = `${shortName} · PV ${sheet.pv.current}/${sheet.pv.max} · PD ${sheet.pd.current}/${sheet.pd.max} · ${STATUS_LABELS[sheet.status]} (${VITAL_STATE_LABELS[vitalState]})${marksTooltip ? ` · ${marksTooltip}` : ''}`;

    if (variant === 'sidebar' && collapsed) {
      return (
        <button
          key={sheet.id}
          type="button"
          role="tab"
          aria-selected={selected}
          disabled={!canSwitch && !selected}
          onClick={() => handlePick(sheet.id)}
          title={title}
          className={`relative mx-auto flex h-10 w-10 items-center justify-center overflow-hidden border-2 bg-z-black transition-colors duration-150 ${
            selected ? 'bg-[#1a1713]' : 'border-z-rule hover:border-z-paper'
          } disabled:cursor-default`}
          style={selected ? { borderColor: pcColor } : undefined}
        >
          <span className="sr-only">{shortName}</span>
          {sheet.avatarUrl ? (
            <img
              src={sheet.avatarUrl}
              decoding="async"
              loading="lazy"
              alt=""
              aria-hidden="true"
              className={`h-full w-full object-cover object-top ${
                vitalState === 'morrendo' ? 'opacity-50' : ''
              }`}
            />
          ) : (
            <svg
              width="32"
              height="32"
              viewBox="0 0 32 32"
              aria-hidden="true"
              className="h-full w-full"
            >
              <text
                x="16"
                y="21"
                textAnchor="middle"
                fill="var(--z-paper)"
                fontFamily="var(--font-anton)"
                fontSize="14"
              >
                {getCharacterMonogram(sheet.name)}
              </text>
            </svg>
          )}
          <span
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-[3px] bg-z-rule"
          >
            <span
              className="block h-full"
              style={{ width: `${pvPct}%`, backgroundColor: pcColor }}
            />
          </span>
        </button>
      );
    }

    return (
      <button
        key={sheet.id}
        type="button"
        role="tab"
        aria-selected={selected}
        disabled={!canSwitch && !selected}
        onClick={() => handlePick(sheet.id)}
        title={title}
        className={`relative flex w-full min-w-0 items-center gap-2.5 border-2 border-l-4 px-2.5 py-2 text-left transition-colors duration-150 ${
          selected
            ? 'border-z-rule bg-[#1a1713] text-z-paper'
            : 'border-transparent bg-z-black text-z-ink3 hover:border-z-rule hover:bg-[#1d1915] hover:text-z-paper'
        } disabled:cursor-default`}
        style={{ borderLeftColor: selected ? pcColor : 'var(--z-rule)' }}
      >
        {/* Miniatura / monograma quadrado Zine */}
        <span
          className={`relative flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden border-2 border-z-rule bg-[#1d1915] ${
            vitalState === 'morrendo' ? 'opacity-60' : ''
          }`}
          style={selected ? { borderColor: pcColor } : undefined}
          aria-hidden="true"
        >
          {sheet.avatarUrl ? (
            <img
              src={sheet.avatarUrl}
              decoding="async"
              loading="lazy"
              alt=""
              aria-hidden="true"
              className="h-full w-full object-cover object-top"
            />
          ) : (
            <span className="font-anton text-[12px] tracking-[0.04em] text-z-ink2">
              {getCharacterMonogram(sheet.name)}
            </span>
          )}
          <span
            className={`absolute bottom-0 right-0 h-2 w-2 border border-z-black ${STATUS_DOT[sheet.status]}`}
          />
        </span>

        {/* Nome + barras PV/PD + contador de condições */}
        <span className="min-w-0 flex-1">
          <span className="flex items-center justify-between gap-1.5">
            <span className="flex min-w-0 items-baseline gap-1.5">
              <span className="truncate font-anton text-[14px] uppercase leading-tight tracking-[0.03em] text-z-paper">
                {shortName}
              </span>
              {isOwnSheet ? (
                <span
                  className="shrink-0 font-typewriter text-[11px]"
                  style={{ color: pcColor }}
                >
                  · Seu
                </span>
              ) : null}
            </span>

            {marksCount > 0 || sheet.dreadDie ? (
              <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[11px] tabular-nums">
                {marksCount > 0 ? (
                  <span
                    className={`inline-flex items-center gap-0.5 ${
                      sheet.lesions.length > 0 ? 'text-z-app2' : 'text-z-app'
                    }`}
                    aria-label={`${marksCount} ${marksCount === 1 ? 'condição ativa' : 'condições ativas'}`}
                  >
                    <Flame className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span>{marksCount}</span>
                  </span>
                ) : null}
                {sheet.dreadDie ? (
                  <span
                    className="inline-flex items-center text-z-app"
                    aria-label={`Dado de Pavor ${sheet.dreadDie}`}
                  >
                    <Skull className="h-3 w-3 shrink-0" aria-hidden="true" />
                  </span>
                ) : null}
              </span>
            ) : null}
          </span>

          {/* Mini barras PV & PD chapadas Zine */}
          <span className="mt-1.5 grid grid-cols-2 gap-2">
            <span className="min-w-0">
              <span className="flex items-baseline justify-between gap-1 font-typewriter text-[11px] leading-none tabular-nums">
                <span
                  className={
                    vitalState === 'morrendo' || vitalState === 'machucado'
                      ? 'text-z-app2'
                      : 'text-z-ink3'
                  }
                >
                  PV
                </span>
                <span className={vitalState === 'morrendo' ? 'text-z-app2' : 'text-z-ink2'}>
                  {sheet.pv.current}/{sheet.pv.max}
                </span>
              </span>
              <span
                aria-hidden="true"
                className="mt-1 block h-[4px] w-full overflow-hidden bg-z-rule"
              >
                <span
                  className="block h-full"
                  style={{ width: `${pvPct}%`, backgroundColor: pcColor }}
                />
              </span>
            </span>

            <span className="min-w-0">
              <span className="flex items-baseline justify-between gap-1 font-typewriter text-[11px] leading-none tabular-nums">
                <span className="text-z-ink3">PD</span>
                <span className="text-z-ink2">
                  {sheet.pd.current}/{sheet.pd.max}
                </span>
              </span>
              <span
                aria-hidden="true"
                className="mt-1 block h-[4px] w-full overflow-hidden bg-z-rule"
              >
                <span
                  className="block h-full bg-z-paper"
                  style={{ width: `${pdPct}%` }}
                />
              </span>
            </span>
          </span>
        </span>
      </button>
    );
  };

  if (variant === 'mobile-only') {
    return (
      <section
        aria-label="Barra de grupo ao vivo"
        className="mb-2 border-b-[3px] border-z-rule md:hidden"
      >
        <div className="flex items-center justify-between gap-2 px-1 py-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className={`relative flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden border-2 bg-[#1d1915] ${
                activeVital === 'morrendo' ? 'opacity-60' : ''
              }`}
              style={{ borderColor: activeColor }}
              aria-hidden="true"
            >
              {activeSheet.avatarUrl ? (
                <img
                  src={activeSheet.avatarUrl}
                  decoding="async"
                  loading="lazy"
                  alt=""
                  aria-hidden="true"
                  className="h-full w-full object-cover object-top"
                />
              ) : (
                <span className="font-anton text-[13px] text-z-paper">
                  {getCharacterMonogram(activeSheet.name)}
                </span>
              )}
              <span
                className={`absolute bottom-0 right-0 h-2 w-2 border border-z-black ${STATUS_DOT[activeSheet.status]}`}
              />
            </span>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="truncate font-anton text-[15px] uppercase tracking-[0.03em] text-z-paper">
                  {getShortName(activeSheet)}
                </span>
                {activeMarks > 0 ? (
                  <span className="inline-flex shrink-0 items-center gap-0.5 font-mono text-[12px] tabular-nums text-z-app">
                    <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                    {activeMarks}
                  </span>
                ) : null}
              </div>
              <div className="font-typewriter text-[12px] leading-tight tabular-nums text-z-ink3">
                PV {activeSheet.pv.current}/{activeSheet.pv.max} · PD {activeSheet.pd.current}/
                {activeSheet.pd.max}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="party-vitals-mobile-list"
            className="z-btn ctl-sm shrink-0"
          >
            <span className="tabular-nums">Grupo ({sheets.length})</span>
            {mobileOpen ? (
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>

        {mobileOpen ? (
          <div
            id="party-vitals-mobile-list"
            role="tablist"
            aria-label="Selecionar personagem"
            className="space-y-1 border-t-2 border-z-rule py-2"
          >
            {sheets.map((sheet) => renderMemberButton(sheet))}
          </div>
        ) : null}
      </section>
    );
  }

  // Variante sidebar: subseção sob "Fichas" na barra lateral
  return (
    <div
      role="tablist"
      aria-label="Selecionar personagem"
      className={
        collapsed
          ? 'mt-1.5 flex flex-col gap-1.5'
          : 'ml-2.5 mt-1.5 flex flex-col gap-1 border-l-[3px] border-z-rule pl-2'
      }
    >
      {sheets.map((sheet) => renderMemberButton(sheet))}
    </div>
  );
};
