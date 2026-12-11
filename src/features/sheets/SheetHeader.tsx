import React, { useEffect, useState } from 'react';
import { Edit3, ExternalLink, Lock, UserMinus } from 'lucide-react';
import { useCampaign } from '../../lib/store';
import { restoreAt, useUndoToast } from '../../components/UndoToast';
import { TIER_BONUS } from '../../lib/op2-rules';
import type { CharacterSheet, PlayerSheetPatch, ProfileType, TierType } from '../../types';
import { PROFILES, TIERS } from './sheet-front-shared';
import { VITAL_STATE_LABELS, getSheetVitalState, type PortraitVitalState } from './sheet-utils';

const VITAL_STATE_BADGE_CLASS: Record<Exclude<PortraitVitalState, 'estavel'>, string> = {
  morrendo: 'border-crimson-line bg-crimson-wash text-crimson-text',
  machucado: 'border-crimson-line bg-crimson-wash text-crimson-text',
  perturbado: 'border-valgris-line bg-valgris-wash text-valgris-bright',
};

/** Cabeçalho R3 da ficha: nome monumental em Cinzel 900 à esquerda, perfil/vocação/nível à direita. */
interface SheetHeaderProps {
  sheet: CharacterSheet;
  canEditOperational: boolean;
  canEditStructural: boolean;
  onUpdateOperational: (patch: PlayerSheetPatch) => void;
  onUpdateFullSheet: (updater: (prev: CharacterSheet) => CharacterSheet) => void;
}

export const SheetHeader: React.FC<SheetHeaderProps> = ({
  sheet,
  canEditOperational,
  canEditStructural,
  onUpdateOperational,
  onUpdateFullSheet,
}) => {
  const [editingHeader, setEditingHeader] = useState(false);
  const { updateCampaign } = useCampaign();
  const offerUndo = useUndoToast();

  // Mestre: tira o personagem do grupo (ex.: ficou no castelo como NPC). Dá 6 s para desfazer.
  const removeFromGroup = () => {
    const removed = sheet;
    let index = -1;
    void updateCampaign((prev) => {
      index = prev.sheets.findIndex((s) => s.id === removed.id);
      return { ...prev, sheets: prev.sheets.filter((s) => s.id !== removed.id) };
    });
    offerUndo(
      <>
        <strong className="font-medium">{removed.name}</strong> saiu do grupo.
      </>,
      () => void updateCampaign((prev) => ({ ...prev, sheets: restoreAt(prev.sheets, index, removed) }))
    );
  };
  const [prepDraft, setPrepDraft] = useState(sheet.prepAdvantage ?? '');
  const [editingPrep, setEditingPrep] = useState(false);
  const vitalState = getSheetVitalState(sheet);

  useEffect(() => {
    setEditingHeader(false);
    setEditingPrep(false);
    setPrepDraft(sheet.prepAdvantage ?? '');
  }, [sheet.id, sheet.prepAdvantage]);

  return (
    <header className="space-y-2.5">
      {/* Linha principal R3: Nome monumental à esquerda · Perfil ◆ Vocação · Nível (círculo) à direita */}
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-3">
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1">
          <h1 className="sheet-name text-ink">{sheet.name}</h1>
          {sheet.alias ? (
            <span className="sheet-alias text-[20px] sm:text-[24px]">{sheet.alias}</span>
          ) : null}
          {vitalState !== 'estavel' ? (
            <span
              data-vital-state={vitalState}
              className={`font-ui inline-flex items-center rounded-[4px] border px-2 py-0.5 text-[13px] font-semibold tracking-[0.04em] ${VITAL_STATE_BADGE_CLASS[vitalState]}`}
            >
              {VITAL_STATE_LABELS[vitalState]}
            </span>
          ) : null}
          {!canEditOperational ? (
            <span
              className="font-ui inline-flex items-center gap-1 text-[13px] font-medium text-ink-muted"
              title="Modo leitura — apenas o dono da ficha ou o Mestre pode editar"
            >
              <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> Somente leitura
            </span>
          ) : null}
        </div>

        <div className="font-display flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="r3-bn">{sheet.profile}</span>
          <span className="text-[15px] font-semibold tracking-[0.14em] text-ink">
            ◆ {sheet.vocation}
          </span>
          <span className="inline-flex items-center gap-2.5">
            <span className="text-[15px] tracking-[0.14em] text-ink-muted">Nível</span>
            <span
              title={TIER_BONUS[sheet.tier]?.label ?? sheet.tier}
              className="tabular-nums inline-grid h-[34px] w-[34px] place-items-center rounded-full border border-[rgba(233,228,218,0.5)] text-[20px] font-bold leading-none text-ink"
            >
              {sheet.level}
            </span>
          </span>
        </div>
      </div>

      {/* Linha secundária discreta: Patamar, Jogador, Preparação, RPGpedia e edição DM */}
      <div className="font-ui flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line-subtle pb-4 text-[13px] text-ink-muted">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <span>{TIER_BONUS[sheet.tier]?.label ?? sheet.tier}</span>
          {sheet.playerName ? (
            <>
              <span aria-hidden="true" className="text-ink-faint">·</span>
              <span>Jogador: {sheet.playerName}</span>
            </>
          ) : null}
          {sheet.rpgpediaUrl ? (
            <>
              <span aria-hidden="true" className="text-ink-faint">·</span>
              <a
                href={sheet.rpgpediaUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-ink-secondary [@media(hover:hover)]:hover:text-ink [@media(hover:hover)]:hover:underline"
              >
                RPGpedia <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </>
          ) : null}

          <span aria-hidden="true" className="text-ink-faint">·</span>

          <div className="inline-flex flex-wrap items-center gap-1.5">
            <span>Preparação:</span>
            {editingPrep ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onUpdateOperational({ prepAdvantage: prepDraft.trim() });
                  setEditingPrep(false);
                }}
                className="inline-flex flex-wrap items-center gap-1.5"
              >
                <input
                  type="text"
                  value={prepDraft}
                  onChange={(e) => setPrepDraft(e.target.value)}
                  placeholder="Ex.: Ração quente da Cozinha (+1d4 PV)…"
                  aria-label="Vantagem de preparação"
                  className="dossier-input w-full max-w-[18rem] px-2.5 py-1 text-[13px]"
                  autoFocus
                />
                <button type="submit" className="r3-tg">
                  Salvar
                </button>
                <button
                  type="button"
                  onClick={() => setEditingPrep(false)}
                  className="btn-ghost ctl-sm"
                >
                  Cancelar
                </button>
              </form>
            ) : (
              <button
                type="button"
                disabled={!canEditOperational}
                onClick={() => {
                  setPrepDraft(sheet.prepAdvantage ?? '');
                  setEditingPrep(true);
                }}
                className={`rounded-[4px] px-1.5 py-0.5 text-left font-sans ${
                  sheet.prepAdvantage ? 'text-ink-secondary' : 'italic text-ink-muted'
                } ${canEditOperational ? '[@media(hover:hover)]:hover:bg-[rgba(233,228,218,0.06)] [@media(hover:hover)]:hover:text-ink' : 'cursor-default'}`}
              >
                {sheet.prepAdvantage ||
                  (canEditOperational ? 'Definir vantagem de preparação…' : 'Nenhuma')}
              </button>
            )}
          </div>
        </div>

        {canEditStructural ? (
          <button
            type="button"
            onClick={() => setEditingHeader((v) => !v)}
            className="r3-tg shrink-0"
          >
            <Edit3 className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
            <span>{editingHeader ? 'Concluir' : 'Editar identidade'}</span>
          </button>
        ) : null}
      </div>

      {/* Edição inline de identidade (somente DM) */}
      {canEditStructural && editingHeader ? (
        <div className="dossier-surface grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-[13px] text-ink-secondary">
            Nome
            <input
              type="text"
              value={sheet.name}
              onChange={(e) =>
                onUpdateFullSheet((prev) => ({ ...prev, name: e.target.value }))
              }
              className="dossier-input mt-1 w-full px-2.5 py-1.5 text-[14px]"
            />
          </label>
          <label className="text-[13px] text-ink-secondary">
            Alcunha / Alias
            <input
              type="text"
              value={sheet.alias ?? ''}
              onChange={(e) =>
                onUpdateFullSheet((prev) => ({
                  ...prev,
                  alias: e.target.value || undefined,
                }))
              }
              className="dossier-input mt-1 w-full px-2.5 py-1.5 text-[14px]"
            />
          </label>
          <label className="text-[13px] text-ink-secondary">
            Jogador
            <input
              type="text"
              value={sheet.playerName ?? ''}
              onChange={(e) =>
                onUpdateFullSheet((prev) => ({
                  ...prev,
                  playerName: e.target.value || undefined,
                }))
              }
              className="dossier-input mt-1 w-full px-2.5 py-1.5 text-[14px]"
            />
          </label>
          <label className="text-[13px] text-ink-secondary">
            Perfil
            <select
              value={sheet.profile}
              onChange={(e) =>
                onUpdateFullSheet((prev) => ({
                  ...prev,
                  profile: e.target.value as ProfileType,
                }))
              }
              className="dossier-input mt-1 w-full px-2.5 py-1.5 text-[14px]"
            >
              {PROFILES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </label>
          <label className="text-[13px] text-ink-secondary">
            Vocação
            <input
              type="text"
              value={sheet.vocation}
              onChange={(e) =>
                onUpdateFullSheet((prev) => ({ ...prev, vocation: e.target.value }))
              }
              className="dossier-input mt-1 w-full px-2.5 py-1.5 text-[14px]"
            />
          </label>
          <label className="text-[13px] text-ink-secondary">
            Nível
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={20}
              value={sheet.level}
              onChange={(e) =>
                onUpdateFullSheet((prev) => ({
                  ...prev,
                  level: Math.max(1, Number.parseInt(e.target.value, 10) || 1),
                }))
              }
              className="dossier-input tabular-nums mt-1 w-full px-2.5 py-1.5 text-[14px]"
            />
          </label>
          <label className="text-[13px] text-ink-secondary">
            Patamar
            <select
              value={sheet.tier}
              onChange={(e) =>
                onUpdateFullSheet((prev) => ({ ...prev, tier: e.target.value as TierType }))
              }
              className="dossier-input mt-1 w-full px-2.5 py-1.5 text-[14px]"
            >
              {TIERS.map((t) => (
                <option key={t} value={t}>
                  {TIER_BONUS[t].label}
                </option>
              ))}
            </select>
          </label>
          <div className="flex items-end sm:col-span-2 lg:col-span-4">
            <button
              type="button"
              onClick={removeFromGroup}
              className="btn-ghost ctl-md gap-1.5 px-2.5 text-crimson-text"
              title="Tira a ficha do app (a nota no vault continua)"
            >
              <UserMinus className="h-3.5 w-3.5" aria-hidden="true" />
              Tirar {sheet.name} do grupo
            </button>
          </div>
        </div>
      ) : null}
    </header>
  );
};
