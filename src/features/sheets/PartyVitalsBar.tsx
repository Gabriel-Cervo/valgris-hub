import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Flame, Skull } from 'lucide-react';
import type { CharacterSheet } from '../../types';
import {
  VITAL_STATE_LABELS,
  getCharacterMonogram,
  getSheetActiveMarksCount,
  getSheetVitalState,
} from './sheet-utils';

export interface PartyVitalsBarProps {
  sheets: CharacterSheet[];
  activeSheetId: string;
  ownSheetId: string | null;
  isDmView: boolean;
  canSwitch?: boolean;
  onSelectSheet: (sheetId: string) => void;
}

const STATUS_DOT: Record<CharacterSheet['status'], string> = {
  ativo: 'bg-[#4E9F6E]',
  ferido: 'bg-brass',
  moribundo: 'bg-crimson',
  inativo: 'bg-ink-faint',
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
  return Math.max(0, Math.min(100, Math.round((current / max) * 100)));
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
  onSelectSheet,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  if (sheets.length === 0) return null;

  const activeSheet = sheets.find((s) => s.id === activeSheetId) ?? sheets[0];
  const activeVital = getSheetVitalState(activeSheet);
  const activeMarks = getSheetActiveMarksCount(activeSheet);

  const handlePick = (sheetId: string) => {
    if (!canSwitch) return;
    onSelectSheet(sheetId);
    setMobileOpen(false);
  };

  const renderMemberButton = (sheet: CharacterSheet, compactMobile = false) => {
    const selected = sheet.id === activeSheet.id;
    const isOwnSheet = ownSheetId === sheet.id && !isDmView;
    const vitalState = getSheetVitalState(sheet);
    const marksCount = getSheetActiveMarksCount(sheet);
    const pvPct = getRatioPercent(sheet.pv.current, sheet.pv.max);
    const pdPct = getRatioPercent(sheet.pd.current, sheet.pd.max);
    const marksTooltip = buildMarksTooltip(sheet);
    const shortName = getShortName(sheet);

    const pvFillClass =
      vitalState === 'morrendo' || vitalState === 'machucado'
        ? 'bg-crimson'
        : 'bg-ink/80';
    const pdFillClass =
      vitalState === 'perturbado' ? 'bg-valgris-bright' : 'bg-valgris-bright/80';

    return (
      <button
        key={sheet.id}
        type="button"
        role="tab"
        aria-selected={selected}
        disabled={!canSwitch && !selected}
        onClick={() => handlePick(sheet.id)}
        title={`${shortName} · ${STATUS_LABELS[sheet.status]} (${VITAL_STATE_LABELS[vitalState]})${marksTooltip ? ` · ${marksTooltip}` : ''}`}
        className={`relative flex min-w-0 items-center gap-2.5 text-left transition-colors duration-[120ms] ${
          compactMobile ? 'w-full px-3 py-2.5' : 'px-3 py-2.5'
        } ${
          selected
            ? 'bg-[rgba(233,228,218,0.06)] text-ink'
            : 'bg-transparent text-ink-muted [@media(hover:hover)]:hover:bg-[rgba(233,228,218,0.04)] [@media(hover:hover)]:hover:text-ink'
        } disabled:cursor-default`}
      >
        {/* Miniatura / monograma */}
        <span
          className={`img-outline relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-[4px] bg-surface ${
            vitalState === 'morrendo' ? 'grayscale' : ''
          }`}
          aria-hidden="true"
        >
          {sheet.avatarUrl ? (
            <img
              src={sheet.avatarUrl}
              alt=""
              aria-hidden="true"
              className="h-full w-full object-cover object-top"
            />
          ) : (
            <span className="font-display text-[13px] font-semibold tracking-[0.04em] text-ink-secondary">
              {getCharacterMonogram(sheet.name)}
            </span>
          )}
          <span
            className={`absolute bottom-0.5 right-0.5 h-2 w-2 rounded-full border border-void ${STATUS_DOT[sheet.status]}`}
          />
        </span>

        {/* Nome + barras PV/PD + contador de condições */}
        <span className="min-w-0 flex-1">
          <span className="flex items-center justify-between gap-2">
            <span className="flex min-w-0 items-baseline gap-1.5">
              <span className="font-display truncate text-[14px] font-semibold leading-tight tracking-[0.04em] text-ink">
                {shortName}
              </span>
              {isOwnSheet ? (
                <span className="font-ui shrink-0 text-[13px] font-semibold text-crimson-text">
                  · Seu
                </span>
              ) : null}
            </span>

            {marksCount > 0 || sheet.dreadDie ? (
              <span className="font-ui tabular-nums inline-flex shrink-0 items-center gap-1.5 text-[13px] font-semibold">
                {marksCount > 0 ? (
                  <span
                    className={`inline-flex items-center gap-1 ${
                      sheet.lesions.length > 0 ? 'text-crimson-text' : 'text-brass'
                    }`}
                    aria-label={`${marksCount} ${marksCount === 1 ? 'condição ativa' : 'condições ativas'}`}
                  >
                    <Flame className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{marksCount}</span>
                  </span>
                ) : null}
                {sheet.dreadDie ? (
                  <span
                    className="inline-flex items-center gap-0.5 text-brass"
                    aria-label={`Dado de Pavor ${sheet.dreadDie}`}
                  >
                    <Skull className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </span>
                ) : null}
              </span>
            ) : null}
          </span>

          {/* Mini barras PV & PD */}
          <span className="mt-1.5 grid grid-cols-2 gap-2.5">
            <span className="min-w-0">
              <span className="font-ui tabular-nums flex items-baseline justify-between gap-1 text-[13px] leading-none">
                <span
                  className={
                    vitalState === 'morrendo' || vitalState === 'machucado'
                      ? 'font-semibold text-crimson-text'
                      : 'font-medium text-ink-muted'
                  }
                >
                  PV
                </span>
                <span
                  className={
                    vitalState === 'morrendo'
                      ? 'font-semibold text-crimson-text'
                      : 'font-medium text-ink-secondary'
                  }
                >
                  {sheet.pv.current}/{sheet.pv.max}
                </span>
              </span>
              <span
                aria-hidden="true"
                className="mt-1 block h-[3px] w-full overflow-hidden bg-[rgba(233,228,218,0.12)]"
              >
                <span
                  className={`block h-full ${pvFillClass}`}
                  style={{ width: `${pvPct}%` }}
                />
              </span>
            </span>

            <span className="min-w-0">
              <span className="font-ui tabular-nums flex items-baseline justify-between gap-1 text-[13px] leading-none">
                <span
                  className={
                    vitalState === 'perturbado'
                      ? 'font-semibold text-valgris-bright'
                      : 'font-medium text-ink-muted'
                  }
                >
                  PD
                </span>
                <span className="font-medium text-ink-secondary">
                  {sheet.pd.current}/{sheet.pd.max}
                </span>
              </span>
              <span
                aria-hidden="true"
                className="mt-1 block h-[3px] w-full overflow-hidden bg-[rgba(233,228,218,0.12)]"
              >
                <span
                  className={`block h-full ${pdFillClass}`}
                  style={{ width: `${pdPct}%` }}
                />
              </span>
            </span>
          </span>
        </span>

        {selected ? (
          <span
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-[2px] bg-crimson"
          />
        ) : null}
      </button>
    );
  };

  return (
    <section
      aria-label="Barra de grupo ao vivo"
      className="border-b border-line-subtle"
    >
      {/* Mobile (< md): resumo compacto da ficha ativa + botão recolhível do grupo */}
      <div className="md:hidden">
        <div className="flex items-center justify-between gap-2 py-2">
          <div className="flex min-w-0 items-center gap-2">
            <span
              className={`img-outline relative flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-[4px] bg-surface ${
                activeVital === 'morrendo' ? 'grayscale' : ''
              }`}
              aria-hidden="true"
            >
              {activeSheet.avatarUrl ? (
                <img
                  src={activeSheet.avatarUrl}
                  alt=""
                  aria-hidden="true"
                  className="h-full w-full object-cover object-top"
                />
              ) : (
                <span className="font-display text-[13px] font-semibold text-ink-secondary">
                  {getCharacterMonogram(activeSheet.name)}
                </span>
              )}
              <span
                className={`absolute bottom-0.5 right-0.5 h-1.5 w-1.5 rounded-full ${STATUS_DOT[activeSheet.status]}`}
              />
            </span>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-display truncate text-[14px] font-semibold tracking-[0.04em] text-ink">
                  {getShortName(activeSheet)}
                </span>
                {activeMarks > 0 ? (
                  <span className="font-ui tabular-nums inline-flex shrink-0 items-center gap-0.5 text-[13px] font-semibold text-brass">
                    <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                    {activeMarks}
                  </span>
                ) : null}
              </div>
              <div className="font-ui tabular-nums text-[13px] leading-tight text-ink-muted">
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
            className="r3-tg shrink-0"
          >
            <span className="tabular-nums">Grupo ({sheets.length})</span>
            {mobileOpen ? (
              <ChevronUp className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
            )}
          </button>
        </div>

        {mobileOpen ? (
          <div
            id="party-vitals-mobile-list"
            role="tablist"
            aria-label="Selecionar personagem"
            className="divide-y divide-line-subtle border-t border-line-subtle"
          >
            {sheets.map((sheet) => renderMemberButton(sheet, true))}
          </div>
        ) : null}
      </div>

      {/* Desktop (md+): tira limpa em 2 ou 4 colunas separadas por fios 1px */}
      <div
        role="tablist"
        aria-label="Selecionar personagem"
        className="hidden md:grid md:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-line-subtle [&>button:nth-child(odd)]:md:border-r [&>button:nth-child(odd)]:md:border-line-subtle [&>button:nth-child(n+3)]:md:border-t [&>button:nth-child(n+3)]:md:border-line-subtle lg:[&>button]:border-r-0 lg:[&>button]:border-t-0"
      >
        {sheets.map((sheet) => renderMemberButton(sheet, false))}
      </div>
    </section>
  );
};
