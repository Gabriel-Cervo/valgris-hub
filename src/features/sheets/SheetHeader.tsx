import React, { useEffect, useState } from 'react';
import { Edit3, ExternalLink, ImageUp, Lock } from 'lucide-react';
import { resizeImageToDataUrl } from '../../lib/image-resize';
import { TIER_BONUS } from '../../lib/op2-rules';
import type { CharacterSheet, PlayerSheetPatch, ProfileType, TierType } from '../../types';
import { getCharacterMonogram } from './sheet-utils';
import { PROFILES, TIERS } from './sheet-front-shared';

/** Cabeçalho da ficha: retrato, nome, vocação, nível, Vantagem de Preparação e edição de identidade do mestre. */
interface SheetHeaderProps {
  sheet: CharacterSheet;
  canEditOperational: boolean;
  canEditStructural: boolean;
  onUpdateOperational: (patch: PlayerSheetPatch) => void;
  onUpdateFullSheet: (updater: (prev: CharacterSheet) => CharacterSheet) => void;
}

export const SheetHeader: React.FC<SheetHeaderProps> = ({ sheet, canEditOperational, canEditStructural, onUpdateOperational, onUpdateFullSheet }) => {
  const [editingHeader, setEditingHeader] = useState(false);
  const [prepDraft, setPrepDraft] = useState(sheet.prepAdvantage ?? '');
  const [portraitError, setPortraitError] = useState<string | null>(null);
  const [editingPrep, setEditingPrep] = useState(false);

  // Trocar de ficha fecha formulários e descarta rascunhos
  useEffect(() => {
    setEditingHeader(false);
    setEditingPrep(false);
    setPrepDraft(sheet.prepAdvantage ?? '');
     
  }, [sheet.id, sheet.prepAdvantage]);

  return (
    <header className="relative border-b border-line-strong pb-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex min-w-0 items-start gap-4">
          {/* Selo / Monograma ou Retrato em .dossier-frame reto */}
          <div className="dossier-frame relative flex h-16 w-16 shrink-0 items-center lg:hidden justify-center overflow-hidden rounded-[2px] bg-surface">
            {sheet.avatarUrl ? (
              <img
                src={sheet.avatarUrl}
                alt={sheet.name}
                width={64}
                height={64}
                className="h-full w-full object-cover"
              />
            ) : (
              <>
                <svg
                  width={52}
                  height={52}
                  viewBox="0 0 56 56"
                  className="pointer-events-none absolute inset-0 m-auto opacity-35"
                  aria-hidden="true"
                >
                  <path
                    d="M28 4L50 16V40L28 52L6 40V16L28 4Z"
                    fill="none"
                    stroke="#B5262E"
                    strokeWidth="1.2"
                  />
                </svg>
                <span className="font-display relative text-[22px] font-semibold tracking-wide text-ink">
                  {getCharacterMonogram(sheet.name)}
                </span>
              </>
            )}
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
              <h1 className="sheet-name font-display text-[clamp(2.15rem,3.4vw,3rem)] font-semibold leading-[1.05] tracking-[-0.025em] text-ink">
                {sheet.name}
              </h1>
              {sheet.alias ? (
                <span className="sheet-alias font-display text-[22px] font-medium italic text-ink-muted">
                  {sheet.alias}
                </span>
              ) : null}
              {!canEditOperational ? (
                <span
                  className="inline-flex items-center gap-1 text-[13px] text-ink-muted"
                  title="Modo leitura — apenas o dono da ficha ou o Mestre pode editar"
                >
                  <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> Somente leitura
                </span>
              ) : null}
            </div>

            <div className="sheet-meta mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[14px] text-ink-secondary lg:absolute lg:right-0 lg:top-2 lg:mt-0 lg:justify-end">
              <span className="sheet-profile font-medium text-ink">{sheet.profile}</span>
              <span className="text-ink-faint" aria-hidden="true">·</span>
              <span className="sheet-vocation">{sheet.vocation}</span>
              <span className="text-ink-faint" aria-hidden="true">·</span>
              <span className="sheet-level inline-flex items-center gap-1.5 tabular-nums">
                Nível
                <span className="font-display inline-flex h-7 w-7 items-center justify-center rounded-full border border-line-strong text-[17px] [font-variant-numeric:lining-nums] font-semibold leading-none text-ink">
                  {sheet.level}
                </span>
                <span className="text-ink-muted">({TIER_BONUS[sheet.tier]?.label ?? sheet.tier})</span>
              </span>
              {sheet.playerName ? (
                <>
                  <span className="text-ink-faint" aria-hidden="true">·</span>
                  <span>Jogador: {sheet.playerName}</span>
                </>
              ) : null}
              {sheet.rpgpediaUrl ? (
                <>
                  <span className="text-ink-faint" aria-hidden="true">·</span>
                  <a
                    href={sheet.rpgpediaUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-crimson-text [@media(hover:hover)]:hover:underline"
                  >
                    RPGpedia <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </>
              ) : null}
            </div>

            {/* Vantagem de Preparação */}
            <div className="mt-2 flex flex-wrap items-center gap-2 text-[13px]">
              <span className="text-ink-muted">Preparação:</span>
              {editingPrep ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    onUpdateOperational({ prepAdvantage: prepDraft.trim() });
                    setEditingPrep(false);
                  }}
                  className="flex flex-wrap items-center gap-1.5"
                >
                  <input
                    type="text"
                    value={prepDraft}
                    onChange={(e) => setPrepDraft(e.target.value)}
                    placeholder="Ex.: Ração quente da Cozinha (+1d4 PV)…"
                    aria-label="Vantagem de preparação"
                    className="dossier-input w-full max-w-[18rem] rounded-[2px] px-2.5 py-1 text-[13px]"
                    autoFocus
                  />
                  <button
                    type="submit"
                    className="btn-secondary rounded-[2px] px-2.5 py-1 text-[13px] font-medium"
                  >
                    Salvar
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingPrep(false)}
                    className="btn-ghost rounded-[2px] px-2 py-1 text-[13px]"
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
                  className={`rounded-[2px] px-1.5 py-0.5 text-left ${
                    sheet.prepAdvantage ? 'text-ink' : 'italic text-ink-muted'
                  } ${canEditOperational ? '[@media(hover:hover)]:hover:bg-surface-hover' : 'cursor-default'}`}
                >
                  {sheet.prepAdvantage ||
                    (canEditOperational ? 'Definir vantagem de preparação…' : 'Nenhuma')}
                </button>
              )}
            </div>
          </div>
        </div>

        {canEditStructural ? (
          <button
            type="button"
            onClick={() => setEditingHeader((v) => !v)}
            className="btn-ghost inline-flex shrink-0 items-center gap-1.5 rounded-[2px] px-2.5 py-1.5 text-[13px] font-medium"
          >
            <Edit3 className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
            <span>{editingHeader ? 'Concluir edição' : 'Editar identidade'}</span>
          </button>
        ) : null}
      </div>

      {/* Edição inline de identidade (somente DM) */}
      {canEditStructural && editingHeader ? (
        <div className="mt-4 grid gap-3 border-t border-line pt-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-[13px] text-ink-secondary">
            Nome
            <input
              type="text"
              value={sheet.name}
              onChange={(e) =>
                onUpdateFullSheet((prev) => ({ ...prev, name: e.target.value }))
              }
              className="dossier-input mt-1 w-full rounded-[2px] px-2.5 py-1.5 text-[14px]"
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
              className="dossier-input mt-1 w-full rounded-[2px] px-2.5 py-1.5 text-[14px]"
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
              className="dossier-input mt-1 w-full rounded-[2px] px-2.5 py-1.5 text-[14px]"
            />
          </label>
          <div className="text-[13px] text-ink-secondary sm:col-span-2">
            <span id="portrait-label">Retrato (aparece grande à direita da ficha)</span>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <label className="btn-secondary inline-flex cursor-pointer items-center gap-1.5 rounded-[2px] px-2.5 py-1.5 text-[13px] font-medium">
                <ImageUp className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                <span>{sheet.avatarUrl ? 'Trocar imagem' : 'Enviar imagem'}</span>
                <input
                  type="file"
                  accept="image/*"
                  aria-labelledby="portrait-label"
                  className="sr-only"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (!file) return;
                    try {
                      const avatarUrl = await resizeImageToDataUrl(file);
                      onUpdateFullSheet((prev) => ({ ...prev, avatarUrl }));
                      setPortraitError(null);
                    } catch (err) {
                      setPortraitError(err instanceof Error ? err.message : 'Não foi possível ler a imagem.');
                    }
                  }}
                />
              </label>
              <input
                type="url"
                value={sheet.avatarUrl?.startsWith('data:') ? '' : (sheet.avatarUrl ?? '')}
                onChange={(e) =>
                  onUpdateFullSheet((prev) => ({
                    ...prev,
                    avatarUrl: e.target.value || undefined,
                  }))
                }
                placeholder={sheet.avatarUrl?.startsWith('data:') ? 'Imagem enviada' : 'ou cole um link https://…'}
                aria-label="Link do retrato"
                className="dossier-input min-w-0 flex-1 rounded-[2px] px-2.5 py-1.5 text-[14px]"
              />
              {sheet.avatarUrl ? (
                <button
                  type="button"
                  onClick={() => onUpdateFullSheet((prev) => ({ ...prev, avatarUrl: undefined }))}
                  className="btn-ghost rounded-[2px] px-2 py-1.5 text-[13px] text-ink-muted"
                >
                  Remover
                </button>
              ) : null}
            </div>
            {portraitError ? (
              <p role="alert" className="mt-1 text-[13px] text-crimson-text">
                {portraitError}
              </p>
            ) : null}
          </div>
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
              className="dossier-input mt-1 w-full rounded-[2px] px-2.5 py-1.5 text-[14px]"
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
              className="dossier-input mt-1 w-full rounded-[2px] px-2.5 py-1.5 text-[14px]"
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
              className="dossier-input tabular-nums mt-1 w-full rounded-[2px] px-2.5 py-1.5 text-[14px]"
            />
          </label>
          <label className="text-[13px] text-ink-secondary">
            Patamar
            <select
              value={sheet.tier}
              onChange={(e) =>
                onUpdateFullSheet((prev) => ({ ...prev, tier: e.target.value as TierType }))
              }
              className="dossier-input mt-1 w-full rounded-[2px] px-2.5 py-1.5 text-[14px]"
            >
              {TIERS.map((t) => (
                <option key={t} value={t}>
                  {TIER_BONUS[t].label}
                </option>
              ))}
            </select>
          </label>
        </div>
      ) : null}
    </header>
  );
};
