import React, { useEffect, useMemo, useState } from 'react';
import { useEscapeKey } from '../../lib/useEscapeKey';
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
  RollResult,
} from '../../types';
import {
  SUPPLY_DIE_LADDER,
  buildRestLogEntry,
  buildRestSheetPatch,
  computeRestRecovery,
  type CampRestRolls,
  detectCastleRestBonuses,
  rollSupplyDieCheck,
  type RestOptionId,
  type SupplyDieRollOutcome,
} from './sheet-utils';
import { CastleTimePanel, FiresidePanel } from './InterludePanel';

export interface RestInterludeModalProps {
  open: boolean;
  sheet: CharacterSheet;
  allSheets: CharacterSheet[];
  castle: CastleState;
  isDm: boolean;
  canEditOperational: boolean;
  onClose: () => void;
  onApplySheetRest: (sheetId: string, patch: PlayerSheetPatch, log: RollResult) => void;
  onApplyPartyRest?: (patches: Array<{ sheetId: string; patch: PlayerSheetPatch; log: RollResult }>) => void;
  /** Fogueira e Tempo no Castelo não são descanso: não geram registro `kind: 'rest'`. */
  onApplyInterlude: (sheetId: string, patch: PlayerSheetPatch) => void;
  onUpdateSupplyDie?: (nextDie: DieStep) => void;
  onRollCommitted?: (roll: RollResult) => void;
}

type RestTab = 'rest' | 'fireside' | 'castle';

const REST_TABS: ReadonlyArray<{ id: RestTab; label: string }> = [
  { id: 'rest', label: 'Descanso' },
  { id: 'fireside', label: 'Fogueira' },
  { id: 'castle', label: 'Tempo no Castelo' },
];

interface RestOptionMeta {
  id: RestOptionId;
  title: string;
  subtitle: string;
  summary: (hasForja: boolean, hasCapela: boolean) => string;
}

const REST_OPTIONS: readonly RestOptionMeta[] = [
  {
    id: 'camp',
    title: 'Em campo',
    subtitle: 'Acampamento na estrada, mata ou pouso provisório',
    summary: () => '+1d4 PV · +1d4 PD · sem reparo de PA',
  },
  {
    id: 'inn',
    title: 'Em estalagem',
    subtitle: 'Estalagem, vila segura ou outra instalação fora de Valgris',
    summary: () => '+50% PV · +50% PD · sem reparo de PA',
  },
  {
    id: 'valgris',
    title: 'Em Valgris',
    subtitle: 'Descanso protegido no Castelo; as alas ativas entram sozinhas',
    summary: (hasForja, hasCapela) =>
      `PV total · ${hasCapela ? 'PD total (Capela)' : '+50% PD'}${hasForja ? ' · PA total (Forja)' : ''}`,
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
  onApplyInterlude,
  onUpdateSupplyDie,
  onRollCommitted,
}) => {
  const bonuses = useMemo(() => detectCastleRestBonuses(castle.nodes), [castle.nodes]);
  const defaultOption: RestOptionId = 'valgris';

  const [selectedOption, setSelectedOption] = useState<RestOptionId>(defaultOption);
  const [scope, setScope] = useState<'single' | 'party'>('single');
  const [supplyDie, setSupplyDie] = useState<DieStep>(
    SUPPLY_DIE_LADDER.includes(castle.supplyDie) ? castle.supplyDie : 'd6'
  );
  const [supplyRoll, setSupplyRoll] = useState<SupplyDieRollOutcome | null>(null);
  const [supplyApplied, setSupplyApplied] = useState(false);
  const [tab, setTab] = useState<RestTab>('rest');

  useEffect(() => {
    if (!open) return;
    setSelectedOption('valgris');
    setScope('single');
    setSupplyDie(SUPPLY_DIE_LADDER.includes(castle.supplyDie) ? castle.supplyDie : 'd6');
    setSupplyRoll(null);
    setSupplyApplied(false);
  }, [open, castle.supplyDie, sheet.id]);

  useEffect(() => {
    if (open) setTab('rest');
  }, [open, sheet.id]);

  useEscapeKey(onClose, open);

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

  // Em campo: 1d4 de PV e 1d4 de PD, rolados na hora de confirmar
  const rollCamp = (): CampRestRolls | undefined =>
    selectedOption === 'camp'
      ? { pv: 1 + Math.floor(Math.random() * 4), pd: 1 + Math.floor(Math.random() * 4) }
      : undefined;

  const handleConfirmRest = () => {
    if (!canApply) return;
    if (isDm && scope === 'party' && onApplyPartyRest) {
      const patches = allSheets.map((member) => {
        const patch = buildRestSheetPatch(member, selectedOption, bonuses, rollCamp());
        return { sheetId: member.id, patch, log: buildRestLogEntry(member, selectedOption, patch) };
      });
      onApplyPartyRest(patches);
    } else {
      const patch = buildRestSheetPatch(sheet, selectedOption, bonuses, rollCamp());
      onApplySheetRest(sheet.id, patch, buildRestLogEntry(sheet, selectedOption, patch));
    }
    onClose();
  };

  const optionIcon = (id: RestOptionId) => {
    if (id === 'camp') return <Tent className="h-4 w-4 shrink-0 text-z-app" aria-hidden="true" />;
    if (id === 'inn') {
      return <Flame className="h-4 w-4 shrink-0 text-z-app2" aria-hidden="true" />;
    }
    return <Castle className="h-4 w-4 shrink-0 text-z-paper" aria-hidden="true" />;
  };

  const modalContent = (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rest-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="z-panel z-panel--shadow flex max-h-[90dvh] w-full max-w-xl flex-col overflow-hidden">
        {/* Cabeçalho */}
        <div className="flex items-center justify-between border-b-[3px] border-z-rule px-5 py-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <Moon className="h-5 w-5 shrink-0 text-z-app" aria-hidden="true" />
            <div className="min-w-0">
              <h2
                id="rest-modal-title"
                className="z-title text-[28px] leading-none"
              >
                descanso &amp; interlúdio
              </h2>
              <p className="mt-1 truncate text-[13px] text-z-ink3">
                {scope === 'party' && tab === 'rest'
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
            className="z-btn-ghost flex h-9 w-9 shrink-0 items-center justify-center p-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div role="tablist" aria-label="Descanso e interlúdio" className="flex border-b-[3px] border-z-rule">
          {REST_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`rest-tab-${t.id}`}
              aria-selected={tab === t.id}
              aria-controls="rest-tabpanel"
              onClick={() => setTab(t.id)}
              className={`min-h-10 flex-1 px-2 font-anton text-[15px] transition-colors duration-[120ms] ${
                tab === t.id
                  ? 'bg-z-app text-z-black'
                  : 'bg-z-black text-z-ink3 [@media(hover:hover)]:hover:text-z-paper'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Corpo */}
        <div
          id="rest-tabpanel"
          role="tabpanel"
          aria-labelledby={`rest-tab-${tab}`}
          className="space-y-4 overflow-y-auto px-5 py-4"
        >
          {/* Os painéis ficam montados para a rolagem não se perder ao trocar de aba */}
          <div hidden={tab !== 'fireside'}>
            <FiresidePanel
              key={sheet.id}
              sheet={sheet}
              canApply={canApply}
              onApply={(patch) => onApplyInterlude(sheet.id, patch)}
            />
          </div>
          <div hidden={tab !== 'castle'}>
            <CastleTimePanel
              key={sheet.id}
              sheet={sheet}
              canApply={canApply}
              onApply={(patch) => onApplyInterlude(sheet.id, patch)}
              onRollCommitted={onRollCommitted}
            />
          </div>
          {tab === 'rest' ? (
            <>
          {/* Status das instalações detectadas em Valgris */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-b-[2px] border-z-rule pb-3 text-[13px]">
            <span className="text-z-ink3">Valgris detectado:</span>
            <span
              className={`inline-flex items-center gap-1.5 font-anton text-[14px] ${
                bonuses.hasActiveCapela ? 'text-z-app' : 'text-z-ink3'
              }`}
            >
              <Flame className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Capela {bonuses.hasActiveCapela ? 'ativa' : 'inativa'}
            </span>
            <span aria-hidden="true" className="text-z-ink3">
              ·
            </span>
            <span
              className={`inline-flex items-center gap-1.5 font-anton text-[14px] ${
                bonuses.hasActiveForja ? 'text-z-app2' : 'text-z-ink3'
              }`}
            >
              <Hammer className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Forja {bonuses.hasActiveForja ? 'ativa (+PA)' : 'inativa'}
            </span>
          </div>

          {/* Escopo (DM pode descansar 1 PJ ou todo o grupo) */}
          {isDm && onApplyPartyRest && allSheets.length > 1 ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[13px] text-z-ink2">
                Aplicar descanso para
              </span>
              <div
                className="inline-flex border-[2px] border-z-rule"
                role="radiogroup"
                aria-label="Escopo do descanso"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={scope === 'single'}
                  onClick={() => setScope('single')}
                  className={`h-8 px-3 font-anton text-[13px] transition-colors duration-[120ms] ${
                    scope === 'single'
                      ? 'bg-z-app text-z-black'
                      : 'bg-z-black text-z-ink3 [@media(hover:hover)]:hover:text-z-paper'
                  }`}
                >
                  Apenas {sheet.name.split(' ')[0]}
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={scope === 'party'}
                  onClick={() => setScope('party')}
                  className={`inline-flex h-8 items-center gap-1.5 px-3 font-anton text-[13px] transition-colors duration-[120ms] ${
                    scope === 'party'
                      ? 'bg-z-app text-z-black'
                      : 'bg-z-black text-z-ink3 [@media(hover:hover)]:hover:text-z-paper'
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
            className="divide-y-[2px] divide-z-rule border-y-[2px] border-z-rule"
          >
            {REST_OPTIONS.map((opt) => {
              const selected = selectedOption === opt.id;
              const isValgris = opt.id === 'valgris';

              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setSelectedOption(opt.id)}
                  className={`flex w-full items-start justify-between gap-3 py-3 text-left transition-colors duration-[120ms] ${
                    selected
                      ? 'border-l-[4px] border-l-z-app bg-z-black pl-3 pr-2'
                      : 'pl-1 pr-2 [@media(hover:hover)]:hover:bg-surface-hover'
                  }`}
                >
                  <div className="flex min-w-0 items-start gap-2.5">
                    <span className="mt-0.5">{optionIcon(opt.id)}</span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-anton text-[17px] text-z-paper">
                          {opt.title}
                        </span>
                        {isValgris && (bonuses.hasActiveCapela || bonuses.hasActiveForja) ? (
                          <span className="font-anton text-[13px] text-z-app">
                            · {[bonuses.hasActiveCapela ? 'Capela' : null, bonuses.hasActiveForja ? 'Forja' : null]
                              .filter(Boolean)
                              .join(' + ')}{' '}
                            ativa
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-0.5 text-[13px] text-z-ink3">{opt.subtitle}</p>
                      <p className="mt-1 text-[13px] text-z-ink2">
                        {opt.summary(bonuses.hasActiveForja, bonuses.hasActiveCapela)}
                      </p>
                    </div>
                  </div>

                  {selected ? (
                    <Check
                      className="mt-0.5 h-4 w-4 shrink-0 text-z-app"
                      aria-hidden="true"
                    />
                  ) : null}
                </button>
              );
            })}
          </div>

          {/* Prévia numérica da recuperação */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-z-ink3">
              <span>Prévia da recuperação</span>
              <span className="inline-flex items-center gap-1 text-z-ink2">
                <RotateCcw className="h-3.5 w-3.5 text-z-ink3" aria-hidden="true" />
                Zera testes de Lesão/Trauma na cena
              </span>
            </div>

            {scope === 'party' && targetSheets.length > 1 ? (
              <div className="divide-y-[2px] divide-z-rule border-[2px] border-z-rule bg-z-black">
                {targetSheets.map((member) => {
                  const preview = computeRestRecovery(member, selectedOption, bonuses);
                  return (
                    <div
                      key={member.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-[13px]"
                    >
                      <span className="font-anton text-[15px] text-z-paper">
                        {member.alias ? `${member.name.split(' ')[0]} (${member.alias})` : member.name}
                      </span>
                      <span className="tabular-nums text-z-ink2">
                        PV {preview.pvBefore}→
                        <strong className="font-anton text-z-app2">
                          {selectedOption === 'camp' ? '+1d4' : preview.pvAfter}
                        </strong>
                        {' · '}
                        PD {preview.pdBefore}→
                        <strong className="font-anton text-z-paper">
                          {selectedOption === 'camp' ? '+1d4' : preview.pdAfter}
                        </strong>
                        {member.pa.max > 0 ? (
                          <>
                            {' · '}
                            PA {preview.paBefore}→
                            <strong className="font-anton text-z-app">{preview.paAfter}</strong>
                          </>
                        ) : null}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-3 divide-x-[2px] divide-z-rule border-[2px] border-z-rule bg-z-black py-2.5 text-center">
                <div>
                  <div className="text-[13px] text-z-ink3">PV</div>
                  <div className="font-anton tabular-nums mt-0.5 text-[22px] text-z-app2">
                    {selectedOption === 'camp'
                      ? `${activePreview.pvBefore} → +1d4`
                      : `${activePreview.pvBefore} → ${activePreview.pvAfter}`}
                  </div>
                  <div className="tabular-nums text-[13px] text-z-ink3">
                    {selectedOption === 'camp'
                      ? 'rolado ao confirmar'
                      : activePreview.pvDelta > 0
                        ? `+${activePreview.pvDelta}`
                        : 'Cheio'}
                  </div>
                </div>
                <div>
                  <div className="text-[13px] text-z-ink3">PD</div>
                  <div className="font-anton tabular-nums mt-0.5 text-[22px] text-z-paper">
                    {selectedOption === 'camp'
                      ? `${activePreview.pdBefore} → +1d4`
                      : `${activePreview.pdBefore} → ${activePreview.pdAfter}`}
                  </div>
                  <div className="tabular-nums text-[13px] text-z-ink3">
                    {selectedOption === 'camp'
                      ? 'rolado ao confirmar'
                      : activePreview.pdDelta > 0
                        ? `+${activePreview.pdDelta}`
                        : 'Cheio'}
                  </div>
                </div>
                <div>
                  <div className="text-[13px] text-z-ink3">PA</div>
                  <div className="font-anton tabular-nums mt-0.5 text-[22px] text-z-app">
                    {sheet.pa.max > 0 ? `${activePreview.paBefore} → ${activePreview.paAfter}` : '—'}
                  </div>
                  <div className="tabular-nums text-[13px] text-z-ink3">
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

          {/* Dado de Suprimento */}
          <div className="border-t-[2px] border-z-rule pt-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-anton text-[15px] text-z-paper">
                  Dado de Suprimento (opcional)
                </div>
                <p className="text-[13px] text-z-ink3">
                  Em 1–2 o dado cai um passo ({[...SUPPLY_DIE_LADDER].reverse().join(' → ')}).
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
                  className="z-input tabular-nums h-8 px-2.5 font-anton text-[14px]"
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
                  className="z-btn ctl-md"
                >
                  <Dices className="h-3.5 w-3.5 text-z-app" aria-hidden="true" />
                  <span>Rolar {supplyDie}</span>
                </button>
              </div>
            </div>

            <div aria-live="polite">
              {supplyRoll ? (
                <div
                  className={`mt-2.5 flex flex-wrap items-center justify-between gap-2 border-l-[4px] bg-z-black px-3 py-2 text-[13px] ${
                    supplyRoll.steppedDown
                      ? 'border-l-z-app2 text-z-app2'
                      : 'border-l-z-app text-z-ink2'
                  }`}
                >
                  <span className="inline-flex items-center gap-2 tabular-nums">
                    {supplyRoll.steppedDown ? (
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    ) : (
                      <Check className="h-3.5 w-3.5 shrink-0 text-z-app" aria-hidden="true" />
                    )}
                    <span>
                      Rolou <strong className="font-anton text-z-paper">{supplyRoll.rolled}</strong>{' '}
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
                      className="z-btn ctl-sm"
                    >
                      {supplyApplied ? `Castelo atualizado (${supplyRoll.nextDie})` : `Aplicar ${supplyRoll.nextDie} em Valgris`}
                    </button>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>
            </>
          ) : null}
        </div>

        {/* Rodapé */}
        <div className="flex flex-wrap items-center justify-end gap-2 border-t-[3px] border-z-rule px-5 py-3.5">
          <button type="button" onClick={onClose} className="z-btn-ghost ctl-md">
            {tab === 'rest' ? 'Cancelar' : 'Fechar'}
          </button>
          {tab === 'rest' ? (
          <button
            type="button"
            disabled={!canApply}
            onClick={handleConfirmRest}
            className="z-btn-primary ctl-lg gap-2"
          >
            <Moon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {scope === 'party' && isDm && onApplyPartyRest
                ? `Aplicar descanso ao grupo (${allSheets.length})`
                : 'Aplicar descanso'}
            </span>
          </button>
          ) : null}
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
};
