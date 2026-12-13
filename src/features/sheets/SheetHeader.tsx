import React, { useEffect, useId, useState } from 'react';
import { Edit3, ExternalLink, Lock, Trash2, Upload, UserMinus } from 'lucide-react';
import { useCampaignActions } from '../../lib/store';
import { restoreAt, useUndoToast } from '../../components/UndoToast';
import { resizeImageToDataUrl } from '../../lib/image-resize';
import { TIER_BONUS } from '../../lib/op2-rules';
import type { CharacterSheet, PlayerSheetPatch, ProfileType, TierType } from '../../types';
import { PROFILES, TIERS } from './sheet-front-shared';
import {
  VITAL_STATE_LABELS,
  getSheetVitalState,
  toRoman,
} from './sheet-utils';

interface SheetHeaderProps {
  sheet: CharacterSheet;
  canEditOperational: boolean;
  inSession?: boolean;
  canEditStructural: boolean;
  onUpdateOperational: (patch: PlayerSheetPatch) => void;
  onUpdateFullSheet: (updater: (prev: CharacterSheet) => CharacterSheet) => void;
}

/**
 * Coluna 1 (desktop) / Cabeçalho (celular) Zine do Fim:
 * bloco --main torto, retrato P&B com retícula e fita adesiva, nome em UnifrakturCook,
 * perfil/vocação/nível romano em Anton e controles de edição DM / Preparação abaixo.
 */
export const SheetHeader: React.FC<SheetHeaderProps> = ({
  sheet,
  canEditOperational,
  inSession = false,
  canEditStructural,
  onUpdateOperational,
  onUpdateFullSheet,
}) => {
  const inputId = useId();
  const [editingHeader, setEditingHeader] = useState(false);
  const [prepDraft, setPrepDraft] = useState(sheet.prepAdvantage ?? '');
  const [editingPrep, setEditingPrep] = useState(false);
  const [imgBusy, setImgBusy] = useState(false);
  const [imgError, setImgError] = useState<string | null>(null);
  const { updateCampaign } = useCampaignActions();
  const offerUndo = useUndoToast();

  const vitalState = getSheetVitalState(sheet);

  useEffect(() => {
    setEditingHeader(false);
    setEditingPrep(false);
    setPrepDraft(sheet.prepAdvantage ?? '');
    setImgError(null);
  }, [sheet.id, sheet.prepAdvantage]);

  const removeFromGroup = () => {
    const removed = sheet;
    let index = -1;
    void updateCampaign((prev) => {
      index = prev.sheets.findIndex((s) => s.id === removed.id);
      return { ...prev, sheets: prev.sheets.filter((s) => s.id !== removed.id) };
    });
    offerUndo(
      <>
        <strong>{removed.name}</strong> saiu do grupo.
      </>,
      () => void updateCampaign((prev) => ({ ...prev, sheets: restoreAt(prev.sheets, index, removed) }))
    );
  };

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImgBusy(true);
    try {
      const dataUrl = await resizeImageToDataUrl(file);
      onUpdateOperational({ avatarUrl: dataUrl });
      setImgError(null);
    } catch (err) {
      setImgError(err instanceof Error ? err.message : 'Não foi possível ler a imagem.');
    } finally {
      setImgBusy(false);
    }
  };

  const romanLevel = toRoman(sheet.level);
  const trimmedName = sheet.name.trim();
  const maxWordLen = trimmedName
    .split(/\s+/)
    .reduce((max, word) => Math.max(max, word.length), 0);
  const nameSizeClass =
    trimmedName.length > 14 || maxWordLen > 10
      ? 'text-[44px] leading-[0.92] sm:text-[62px] lg:text-[54px] 2xl:text-[62px]'
      : trimmedName.length > 9 || maxWordLen > 8
        ? 'text-[58px] leading-[0.88] sm:text-[80px] lg:text-[68px] 2xl:text-[80px]'
        : 'text-[72px] leading-[0.85] sm:text-[100px] lg:text-[88px] 2xl:text-[104px]';

  return (
    <header className="relative min-w-0">
      {/* Bloco colorido torto --main */}
      <div className="relative pb-6 pt-3 lg:pb-10 lg:pt-2.5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-8 -right-8 -top-10 bottom-0 -rotate-[4deg] lg:-left-[56px] lg:-right-2 lg:-top-[48px] lg:-rotate-[3deg]"
          style={{ backgroundColor: 'var(--main)' }}
        />

        <div className="relative z-10 px-2 lg:px-0 lg:-rotate-[3deg]">
          <div className="flex items-start gap-4 lg:block">
            {/* Retrato original + moldura preta + fita adesiva */}
            <div className="relative shrink-0 -rotate-[5deg] lg:ml-5 lg:rotate-0">
              <div
                data-vital-state={vitalState}
                className="zine-portrait-frame h-[200px] w-[160px] lg:h-[290px] lg:w-[235px] 2xl:h-[330px] 2xl:w-[270px]"
              >
                {sheet.avatarUrl ? (
                  <img
                    src={sheet.avatarUrl}
                    decoding="async"
                    loading="lazy"
                    alt={`Retrato de ${sheet.name}`}
                    className="zine-portrait-img"
                  />
                ) : (
                  <div aria-hidden="true" className="zine-portrait-placeholder" />
                )}

                {canEditOperational && !inSession ? (
                  <div className="absolute bottom-2 right-2 z-10 flex items-center gap-1">
                    {imgBusy ? (
                      <span className="bg-z-black px-1.5 py-0.5 font-typewriter text-[13px] text-z-paper">
                        enviando…
                      </span>
                    ) : null}
                    <label
                      htmlFor={inputId}
                      title={sheet.avatarUrl ? 'Trocar retrato' : 'Enviar retrato'}
                      className={`no-hit inline-flex h-7 w-7 cursor-pointer items-center justify-center bg-z-black text-z-paper hover:text-[var(--main)] ${
                        imgBusy ? 'pointer-events-none opacity-60' : ''
                      }`}
                    >
                      <Upload className="h-4 w-4" aria-hidden="true" />
                      <span className="sr-only">{sheet.avatarUrl ? 'Trocar' : 'Enviar'} retrato de {sheet.name}</span>
                    </label>
                    {sheet.avatarUrl ? (
                      <button
                        type="button"
                        onClick={() => onUpdateOperational({ avatarUrl: null })}
                        aria-label={`Remover retrato de ${sheet.name}`}
                        title="Remover retrato"
                        className="no-hit inline-flex h-7 w-7 items-center justify-center bg-z-black text-z-paper hover:text-[var(--main)]"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    ) : null}
                  </div>
                ) : null}
              </div>

              {canEditOperational && !inSession ? (
                <input
                  id={inputId}
                  type="file"
                  accept="image/*"
                  data-image-picker
                  className="sr-only"
                  onChange={(e) => void handleImageChange(e)}
                />
              ) : null}

              {/* Fita adesiva translúcida */}
              <div
                aria-hidden="true"
                className="zine-tape -top-3 right-3 h-[22px] w-[76px] lg:-top-3.5 lg:right-4 lg:h-[28px] lg:w-[106px]"
              />
            </div>

            {/* Celular: citação + 3 etiquetas empilhadas ao lado do retrato */}
            <div className="flex min-w-0 flex-1 flex-col items-start gap-2.5 pt-1 lg:hidden">
              {sheet.alias ? (
                <p className="m-0 rotate-[2deg] font-typewriter text-[14px] leading-[1.35] text-z-black">
                  &ldquo;{sheet.alias}&rdquo;
                </p>
              ) : null}
              <div className="flex -rotate-[3deg] flex-col items-start gap-1.5">
                <span
                  className="font-anton bg-z-black px-2 py-1 text-[20px] leading-none"
                  style={{ color: 'var(--main)' }}
                >
                  {sheet.profile}
                </span>
                <span className="font-anton bg-z-black px-2 py-1 text-[20px] leading-none text-z-paper">
                  {sheet.vocation}
                </span>
                <span className="font-anton bg-z-paper px-2 py-1 text-[20px] leading-none text-z-black">
                  nível {romanLevel}
                </span>
              </div>
            </div>
          </div>

          {/* Nome gótico (escala adaptativa para nomes longos como Vivienne de Lioncourt) */}
          <h1
            className={`font-gothic zine-flick m-0 mt-2 -rotate-[3deg] break-words tracking-[-0.02em] text-z-black lg:mt-4 lg:rotate-0 ${nameSizeClass}`}
          >
            {sheet.name}
          </h1>

          {/* Desktop: linha de perfil + citação */}
          <div className="mt-2 hidden font-anton text-[20px] leading-tight text-z-black lg:block xl:text-[22px]">
            {sheet.profile} · {sheet.vocation} · nível {romanLevel}
          </div>
          {sheet.alias ? (
            <p className="m-0 mt-2 hidden max-w-[330px] font-typewriter text-[15px] leading-[1.4] text-z-black lg:block">
              &ldquo;{sheet.alias}&rdquo;
            </p>
          ) : null}
        </div>
      </div>

      {imgError ? (
        <p role="alert" className="relative z-10 mt-2 font-typewriter text-[13px] text-z-app2">
          {imgError}
        </p>
      ) : null}

      {/* Metadados e edição DM abaixo do bloco colorido */}
      <div className="relative z-10 mt-5 space-y-2.5 px-1 font-typewriter text-[13px] text-z-ink3 lg:px-0">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
          {vitalState !== 'estavel' ? (
            <span data-vital-state={vitalState} className="z-tag text-[14px]">
              {VITAL_STATE_LABELS[vitalState]}
            </span>
          ) : null}
          {!canEditOperational ? (
            <span
              className="inline-flex items-center gap-1 text-z-ink3"
              title="Modo leitura — apenas o dono da ficha ou o Mestre pode editar"
            >
              <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> somente leitura
            </span>
          ) : null}
          <span>{TIER_BONUS[sheet.tier]?.label ?? sheet.tier}</span>
          {sheet.playerName ? (
            <>
              <span aria-hidden="true">·</span>
              <span>jogador: {sheet.playerName}</span>
            </>
          ) : null}
          {sheet.rpgpediaUrl ? (
            <>
              <span aria-hidden="true">·</span>
              <a
                href={sheet.rpgpediaUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-z-ink2 hover:text-z-paper hover:underline"
              >
                RPGpedia <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </>
          ) : null}
        </div>

        {/* Preparação */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span>preparação:</span>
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
                placeholder="Ex.: Ração quente da Cozinha…"
                aria-label="Vantagem de preparação"
                className="z-input w-full max-w-[16rem] px-2 py-1 text-[16px]"
                autoFocus
              />
              <button type="submit" className="z-btn ctl-sm">
                Salvar
              </button>
              <button
                type="button"
                onClick={() => setEditingPrep(false)}
                className="z-btn-ghost ctl-sm"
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
              className={`bg-transparent p-0 text-left text-z-ink2 hover:underline disabled:cursor-default disabled:no-underline ${
                sheet.prepAdvantage?.trim()
                  ? 'md:border-l-[3px] md:border-[var(--main)] md:bg-[var(--main-wash)] md:px-2 md:py-1 md:text-z-paper md:[overflow-wrap:anywhere]'
                  : 'hover:text-z-paper'
              }`}
            >
              {sheet.prepAdvantage || (canEditOperational ? 'definir…' : 'nenhuma')}
            </button>
          )}
        </div>

        {canEditStructural ? (
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setEditingHeader((v) => !v)}
              className="z-btn ctl-sm"
            >
              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{editingHeader ? 'Concluir' : 'Editar identidade'}</span>
            </button>
          </div>
        ) : null}

        {canEditStructural && editingHeader ? (
          <div className="z-panel grid gap-3 p-3.5 sm:grid-cols-2">
            <label className="text-[13px] text-z-ink2">
              Nome
              <input
                type="text"
                value={sheet.name}
                onChange={(e) =>
                  onUpdateFullSheet((prev) => ({ ...prev, name: e.target.value }))
                }
                className="z-input mt-1 w-full px-2.5 py-1.5 text-[16px]"
              />
            </label>
            <label className="text-[13px] text-z-ink2">
              Alcunha / Frase
              <input
                type="text"
                value={sheet.alias ?? ''}
                onChange={(e) =>
                  onUpdateFullSheet((prev) => ({
                    ...prev,
                    alias: e.target.value || undefined,
                  }))
                }
                className="z-input mt-1 w-full px-2.5 py-1.5 text-[16px]"
              />
            </label>
            <label className="text-[13px] text-z-ink2">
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
                className="z-input mt-1 w-full px-2.5 py-1.5 text-[16px]"
              />
            </label>
            <label className="text-[13px] text-z-ink2">
              Atribuição
              <select
                value={sheet.profile}
                onChange={(e) =>
                  onUpdateFullSheet((prev) => ({
                    ...prev,
                    profile: e.target.value as ProfileType,
                  }))
                }
                className="z-input mt-1 w-full px-2.5 py-1.5 text-[16px]"
              >
                {PROFILES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-[13px] text-z-ink2">
              Vocação
              <input
                type="text"
                value={sheet.vocation}
                onChange={(e) =>
                  onUpdateFullSheet((prev) => ({ ...prev, vocation: e.target.value }))
                }
                className="z-input mt-1 w-full px-2.5 py-1.5 text-[16px]"
              />
            </label>
            <label className="text-[13px] text-z-ink2">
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
                className="z-input tabular-nums mt-1 w-full px-2.5 py-1.5 text-[16px]"
              />
            </label>
            <label className="text-[13px] text-z-ink2 sm:col-span-2">
              Patamar
              <select
                value={sheet.tier}
                onChange={(e) =>
                  onUpdateFullSheet((prev) => ({ ...prev, tier: e.target.value as TierType }))
                }
                className="z-input mt-1 w-full px-2.5 py-1.5 text-[16px]"
              >
                {TIERS.map((t) => (
                  <option key={t} value={t}>
                    {TIER_BONUS[t].label}
                  </option>
                ))}
              </select>
            </label>
            <div className="sm:col-span-2">
              <button
                type="button"
                onClick={removeFromGroup}
                className="z-btn-ghost ctl-sm gap-1.5 text-z-app2"
                title="Tira a ficha do app (a nota no vault continua)"
              >
                <UserMinus className="h-3.5 w-3.5" aria-hidden="true" />
                Tirar {sheet.name} do grupo
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </header>
  );
};
