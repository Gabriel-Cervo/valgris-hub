import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  Castle,
  Check,
  Dices,
  Flame,
  Hammer,
  Moon,
  RotateCcw,
  Tent,
  Users,
  X,
} from 'lucide-react';
import type {
  CastleState,
  CharacterSheet,
  DieStep,
  PlayerSheetPatch,
} from '../../types';
import {
  SUPPLY_DIE_LADDER,
  buildRestSheetPatch,
  computeRestRecovery,
  detectCastleRestBonuses,
  rollSupplyDieCheck,
  type RestOptionId,
  type SupplyDieRollOutcome,
} from './sheet-utils';

export interface RestInterludeModalProps {
  open: boolean;
  sheet: CharacterSheet;
  allSheets: CharacterSheet[];
  castle: CastleState;
  isDm: boolean;
  canEditOperational: boolean;
  onClose: () => void;
  onApplySheetRest: (sheetId: string, patch: PlayerSheetPatch) => void;
  onApplyPartyRest?: (patches: Array<{ sheetId: string; patch: PlayerSheetPatch }>) => void;
  onUpdateSupplyDie?: (nextDie: DieStep) => void;
}

interface RestOptionMeta {
  id: RestOptionId;
  title: string;
  subtitle: string;
  summary: (hasForja: boolean) => string;
}

const REST_OPTIONS: readonly RestOptionMeta[] = [
  {
    id: 'camp',
    title: 'Acampamento',
    subtitle: 'Estrada, mata ou pouso provisório',
    summary: () => '+50% PV · +50% PD · sem reparo de PA',
  },
  {
    id: 'valgris',
    title: 'Abrigo em Valgris',
    subtitle: 'Descanso protegido no Castelo',
    summary: (hasForja) =>
      hasForja ? 'PV total · +50% PD · PA total (Forja)' : 'PV total · +50% PD',
  },
  {
    id: 'valgris_capela',
    title: 'Valgris com Capela ativa',
    subtitle: 'Altar consagrado e repouso pleno',
    summary: (hasForja) =>
      hasForja ? 'PV total · PD total · PA total (Forja)' : 'PV total · PD total',
  },
];

export const RestInterludeModal: React.FC<RestInterludeModalProps> = ({
  open,
  sheet,
  allSheets,
  castle,
  isDm,
  canEditOperational,
  onClose,
  onApplySheetRest,
  onApplyPartyRest,
  onUpdateSupplyDie,
}) => {
  const bonuses = useMemo(() => detectCastleRestBonuses(castle.nodes), [castle.nodes]);
  const defaultOption: RestOptionId = bonuses.hasActiveCapela ? 'valgris_capela' : 'valgris';

  const [selectedOption, setSelectedOption] = useState<RestOptionId>(defaultOption);
  const [scope, setScope] = useState<'single' | 'party'>('single');
  const [supplyDie, setSupplyDie] = useState<DieStep>(
    SUPPLY_DIE_LADDER.includes(castle.supplyDie) ? castle.supplyDie : 'd6'
  );
  const [supplyRoll, setSupplyRoll] = useState<SupplyDieRollOutcome | null>(null);
  const [supplyApplied, setSupplyApplied] = useState(false);

  useEffect(() => {
    if (!open) return;
    setSelectedOption(bonuses.hasActiveCapela ? 'valgris_capela' : 'valgris');
    setScope('single');
    setSupplyDie(SUPPLY_DIE_LADDER.includes(castle.supplyDie) ? castle.supplyDie : 'd6');
    setSupplyRoll(null);
    setSupplyApplied(false);
  }, [open, bonuses.hasActiveCapela, castle.supplyDie, sheet.id]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const targetSheets = useMemo(
    () => (isDm && scope === 'party' && onApplyPartyRest ? allSheets : [sheet]),
    [isDm, scope, onApplyPartyRest, allSheets, sheet]
  );

  const activePreview = useMemo(
    () => computeRestRecovery(sheet, selectedOption, bonuses),
    [sheet, selectedOption, bonuses]
  );

  if (!open || typeof document === 'undefined') return null;

  const canApply = isDm || canEditOperational;

  const handleRollSupply = () => {
    const outcome = rollSupplyDieCheck(supplyDie);
    setSupplyRoll(outcome);
    setSupplyApplied(false);
  };

  const handleApplySupplyStepDown = () => {
    if (!isDm || !onUpdateSupplyDie || !supplyRoll?.nextDie || !supplyRoll.steppedDown) return;
    onUpdateSupplyDie(supplyRoll.nextDie);
    setSupplyDie(supplyRoll.nextDie);
    setSupplyApplied(true);
  };

  const handleConfirmRest = () => {
    if (!canApply) return;
    if (isDm && scope === 'party' && onApplyPartyRest) {
      const patches = allSheets.map((member) => ({
        sheetId: member.id,
        patch: buildRestSheetPatch(member, selectedOption, bonuses),
      }));
      onApplyPartyRest(patches);
    } else {
      const patch = buildRestSheetPatch(sheet, selectedOption, bonuses);
      onApplySheetRest(sheet.id, patch);
    }
    onClose();
  };

  const optionIcon = (id: RestOptionId) => {
    if (id === 'camp') return <Tent className="h-4 w-4 shrink-0 text-brass" aria-hidden="true" />;
    if (id === 'valgris_capela') {
      return <Flame className="h-4 w-4 shrink-0 text-valgris-bright" aria-hidden="true" />;
    }
    return <Castle className="h-4 w-4 shrink-0 text-ink-secondary" aria-hidden="true" />;
  };

  const modalContent = (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-void/85 p-4 backdrop-blur-[4px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rest-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="dossier-frame dossier-modal-surface animate-dossier-in flex max-h-[90dvh] w-full max-w-xl flex-col overflow-hidden rounded-[4px]">
        {/* Cabeçalho */}
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <Moon className="h-4 w-4 shrink-0 text-valgris-bright" aria-hidden="true" />
            <div className="min-w-0">
              <h2
                id="rest-modal-title"
                className="font-display text-[20px] font-semibold leading-tight text-ink"
              >
                Descanso & Interlúdio
              </h2>
              <p className="truncate font-ui text-[13px] text-ink-muted">
                {scope === 'party'
                  ? `Grupo inteiro (${allSheets.length} PJs)`
                  : sheet.alias
                    ? `${sheet.name} (${sheet.alias})`
                    : sheet.name}{' '}
                · Regras Homebrew OP2
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar assistente de descanso"
            className="btn-ghost flex h-9 w-9 shrink-0 items-center justify-center text-ink-muted"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Corpo */}
        <div className="space-y-4 overflow-y-auto px-5 py-4">
          {/* Status das instalações detectadas em Valgris */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-b border-line-subtle pb-3 font-ui text-[13px]">
            <span className="text-ink-muted">Valgris detectado:</span>
            <span
              className={`inline-flex items-center gap-1.5 font-medium ${
                bonuses.hasActiveCapela ? 'text-valgris-bright' : 'text-ink-muted'
              }`}
            >
              <Flame className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Capela {bonuses.hasActiveCapela ? 'ativa' : 'inativa'}
            </span>
            <span aria-hidden="true" className="text-ink-faint">
              ·
            </span>
            <span
              className={`inline-flex items-center gap-1.5 font-medium ${
                bonuses.hasActiveForja ? 'text-brass' : 'text-ink-muted'
              }`}
            >
              <Hammer className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Forja {bonuses.hasActiveForja ? 'ativa (+PA)' : 'inativa'}
            </span>
          </div>

          {/* Escopo (DM pode descansar 1 PJ ou todo o grupo) */}
          {isDm && onApplyPartyRest && allSheets.length > 1 ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-ui text-[13px] font-medium text-ink-secondary">
                Aplicar descanso para
              </span>
              <div
                className="inline-flex divide-x divide-line rounded-[4px] border border-line font-ui text-[13px]"
                role="radiogroup"
                aria-label="Escopo do descanso"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={scope === 'single'}
                  onClick={() => setScope('single')}
                  className={`h-8 px-3 font-semibold transition-colors duration-[120ms] ${
                    scope === 'single'
                      ? 'bg-[rgba(233,228,218,0.1)] text-ink'
                      : 'text-ink-muted [@media(hover:hover)]:hover:text-ink'
                  }`}
                >
                  Apenas {sheet.name.split(' ')[0]}
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={scope === 'party'}
                  onClick={() => setScope('party')}
                  className={`inline-flex h-8 items-center gap-1.5 px-3 font-semibold transition-colors duration-[120ms] ${
                    scope === 'party'
                      ? 'bg-[rgba(233,228,218,0.1)] text-ink'
                      : 'text-ink-muted [@media(hover:hover)]:hover:text-ink'
                  }`}
                >
                  <Users className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Todo o grupo ({allSheets.length})</span>
                </button>
              </div>
            </div>
          ) : null}

          {/* Modalidades de Descanso (1 clique) */}
          <div
            role="radiogroup"
            aria-label="Modalidade de descanso"
            className="divide-y divide-line-subtle border-y border-line"
          >
            {REST_OPTIONS.map((opt) => {
              const selected = selectedOption === opt.id;
              const isCapelaRecommended = opt.id === 'valgris_capela' && bonuses.hasActiveCapela;
              const isCapelaInactive = opt.id === 'valgris_capela' && !bonuses.hasActiveCapela;

              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setSelectedOption(opt.id)}
                  className={`flex w-full items-start justify-between gap-3 py-3 text-left transition-colors duration-[120ms] ${
                    selected
                      ? 'border-l-2 border-l-crimson bg-[rgba(233,228,218,0.06)] pl-3 pr-2'
                      : 'pl-1 pr-2 [@media(hover:hover)]:hover:bg-[rgba(233,228,218,0.03)]'
                  }`}
                >
                  <div className="flex min-w-0 items-start gap-2.5">
                    <span className="mt-0.5">{optionIcon(opt.id)}</span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-[15px] font-semibold tracking-[0.04em] text-ink">
                          {opt.title}
                        </span>
                        {isCapelaRecommended ? (
                          <span className="font-ui text-[13px] font-semibold text-valgris-bright">
                            · Ativa
                          </span>
                        ) : null}
                        {isCapelaInactive ? (
                          <span className="font-ui text-[13px] font-medium text-ink-muted">
                            · Capela inativa em Valgris
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-0.5 font-sans text-[13px] text-ink-muted">{opt.subtitle}</p>
                      <p className="mt-1 font-ui text-[13px] font-medium text-ink-secondary">
                        {opt.summary(bonuses.hasActiveForja)}
                      </p>
                    </div>
                  </div>

                  {selected ? (
                    <Check
                      className="mt-0.5 h-4 w-4 shrink-0 text-crimson-text"
                      aria-hidden="true"
                    />
                  ) : null}
                </button>
              );
            })}
          </div>

          {/* Prévia numérica da recuperação */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 font-ui text-[13px] text-ink-muted">
              <span>Prévia da recuperação</span>
              <span className="inline-flex items-center gap-1 text-ink-secondary">
                <RotateCcw className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                Zera testes de Lesão/Trauma na cena
              </span>
            </div>

            {scope === 'party' && targetSheets.length > 1 ? (
              <div className="divide-y divide-line-subtle border border-line-subtle bg-canvas">
                {targetSheets.map((member) => {
                  const preview = computeRestRecovery(member, selectedOption, bonuses);
                  return (
                    <div
                      key={member.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 font-ui text-[13px]"
                    >
                      <span className="font-display font-semibold text-ink">
                        {member.alias ? `${member.name.split(' ')[0]} (${member.alias})` : member.name}
                      </span>
                      <span className="tabular-nums text-ink-secondary">
                        PV {preview.pvBefore}→<strong className="font-semibold text-ink">{preview.pvAfter}</strong>
                        {' · '}
                        PD {preview.pdBefore}→
                        <strong className="font-semibold text-valgris-bright">{preview.pdAfter}</strong>
                        {member.pa.max > 0 ? (
                          <>
                            {' · '}
                            PA {preview.paBefore}→
                            <strong className="font-semibold text-brass">{preview.paAfter}</strong>
                          </>
                        ) : null}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-3 divide-x divide-line border border-line-subtle bg-canvas py-2.5 text-center">
                <div>
                  <div className="font-ui text-[13px] text-ink-muted">PV</div>
                  <div className="font-display tabular-nums mt-0.5 text-[20px] font-semibold text-ink">
                    {activePreview.pvBefore} → {activePreview.pvAfter}
                  </div>
                  <div className="font-ui tabular-nums text-[13px] text-ink-muted">
                    {activePreview.pvDelta > 0 ? `+${activePreview.pvDelta}` : 'Cheio'}
                  </div>
                </div>
                <div>
                  <div className="font-ui text-[13px] text-ink-muted">PD</div>
                  <div className="font-display tabular-nums mt-0.5 text-[20px] font-semibold text-valgris-bright">
                    {activePreview.pdBefore} → {activePreview.pdAfter}
                  </div>
                  <div className="font-ui tabular-nums text-[13px] text-ink-muted">
                    {activePreview.pdDelta > 0 ? `+${activePreview.pdDelta}` : 'Cheio'}
                  </div>
                </div>
                <div>
                  <div className="font-ui text-[13px] text-ink-muted">PA</div>
                  <div className="font-display tabular-nums mt-0.5 text-[20px] font-semibold text-brass">
                    {sheet.pa.max > 0 ? `${activePreview.paBefore} → ${activePreview.paAfter}` : '—'}
                  </div>
                  <div className="font-ui tabular-nums text-[13px] text-ink-muted">
                    {sheet.pa.max === 0
                      ? 'Sem PA'
                      : activePreview.restoresPa
                        ? activePreview.paDelta > 0
                          ? `+${activePreview.paDelta} (Forja)`
                          : 'Cheio (Forja)'
                        : 'Sem Forja'}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Dado de Suprimento (opcional, d12 -> d10 -> d8 -> d6 -> d4; cai em 1-2) */}
          <div className="border-t border-line-subtle pt-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-ui text-[13px] font-semibold text-ink">
                  Dado de Suprimento (opcional)
                </div>
                <p className="font-sans text-[13px] text-ink-muted">
                  Em 1–2 o dado cai um passo (d12 → d10 → d8 → d6 → d4).
                </p>
              </div>

              <div className="flex items-center gap-2">
                <select
                  aria-label="Passo do Dado de Suprimento"
                  value={supplyDie}
                  onChange={(e) => {
                    setSupplyDie(e.target.value as DieStep);
                    setSupplyRoll(null);
                    setSupplyApplied(false);
                  }}
                  className="dossier-input font-ui tabular-nums h-8 px-2.5 text-[13px] font-semibold"
                >
                  {SUPPLY_DIE_LADDER.map((step) => (
                    <option key={step} value={step}>
                      {step}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleRollSupply}
                  className="r3-tg"
                >
                  <Dices className="h-3.5 w-3.5 text-brass" aria-hidden="true" />
                  <span>Rolar {supplyDie}</span>
                </button>
              </div>
            </div>

            <div aria-live="polite">
              {supplyRoll ? (
                <div
                  className={`mt-2.5 flex flex-wrap items-center justify-between gap-2 border-l-2 px-3 py-2 font-ui text-[13px] ${
                    supplyRoll.steppedDown
                      ? 'border-l-crimson bg-crimson-wash text-crimson-text'
                      : 'border-l-line-strong bg-canvas text-ink-secondary'
                  }`}
                >
                  <span className="inline-flex items-center gap-2 tabular-nums">
                    {supplyRoll.steppedDown ? (
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    ) : (
                      <Check className="h-3.5 w-3.5 shrink-0 text-ink" aria-hidden="true" />
                    )}
                    <span>
                      Rolou <strong className="font-semibold text-ink">{supplyRoll.rolled}</strong>{' '}
                      em {supplyRoll.die}:{' '}
                      {supplyRoll.exhausted
                        ? 'Suprimentos esgotados!'
                        : supplyRoll.steppedDown && supplyRoll.nextDie
                          ? `Cai 1 passo (${supplyRoll.die} → ${supplyRoll.nextDie})`
                          : `Mantém ${supplyRoll.die}`}
                    </span>
                  </span>

                  {isDm && onUpdateSupplyDie && supplyRoll.steppedDown && supplyRoll.nextDie ? (
                    <button
                      type="button"
                      disabled={supplyApplied}
                      onClick={handleApplySupplyStepDown}
                      className="r3-tg"
                    >
                      {supplyApplied ? `Castelo atualizado (${supplyRoll.nextDie})` : `Aplicar ${supplyRoll.nextDie} em Valgris`}
                    </button>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>
        </div>

        {/* Rodapé */}
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line px-5 py-3.5">
          <button type="button" onClick={onClose} className="btn-ghost ctl-md">
            Cancelar
          </button>
          <button
            type="button"
            disabled={!canApply}
            onClick={handleConfirmRest}
            className="btn-primary ctl-lg gap-2"
          >
            <Moon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {scope === 'party' && isDm && onApplyPartyRest
                ? `Aplicar descanso ao grupo (${allSheets.length})`
                : 'Aplicar descanso'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
};
