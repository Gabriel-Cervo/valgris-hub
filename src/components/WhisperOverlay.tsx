import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Dices, EyeOff, Lock, X } from 'lucide-react';
import { ATTRIBUTES, DIE_SIDES, SKILL_MAP, executeOp2Roll, parseDieStep } from '../lib/op2-rules';
import { clamp } from '../lib/math';
import { useCampaignState, useCampaignActions } from '../lib/store';
import type { AttributeKey, BlindRollResult, CharacterSheet, DieStep, PlayerWhisper, SkillId } from '../types';

/** Monta um BlindRollResult compatível com OP2 a partir de valores rolados em dados físicos na mesa. */
export function buildPhysicalBlindRoll(
  label: string,
  diceSteps: DieStep[],
  rawValues: number[],
  dreadStep: DieStep | null = null,
  dreadRawValue?: number
): BlindRollResult {
  const normalDice = diceSteps.map((step, i) => {
    const sides = DIE_SIDES[step];
    const value = clamp(Math.trunc(rawValues[i] || 1), 1, sides);
    return {
      sides,
      value,
      kind: 'normal' as const,
      cancelled: false,
      dropped: false,
    };
  });

  const dreadSides = dreadStep ? DIE_SIDES[dreadStep] : null;
  const dreadVal =
    dreadSides && dreadRawValue !== undefined
      ? clamp(Math.trunc(dreadRawValue), 1, dreadSides)
      : undefined;

  if (dreadVal !== undefined) {
    const match = normalDice.find((d) => d.value === dreadVal);
    if (match) match.cancelled = true;
  }

  const activeValues = normalDice.filter((d) => !d.cancelled).map((d) => d.value);
  const allNormal = normalDice.map((d) => d.value);
  const ra = allNormal.length > 0 ? Math.max(...allNormal) : 0;
  const rb = allNormal.length > 0 ? Math.min(...allNormal) : 0;
  const total = activeValues.reduce((sum, v) => sum + v, 0);

  const counts = new Map<number, number>();
  for (const v of allNormal) counts.set(v, (counts.get(v) ?? 0) + 1);
  const isCritSuccess = [...counts.entries()].some(([val, c]) => val >= 6 && c >= 2);
  const isCritFailure = allNormal.length > 0 && allNormal.every((v) => v === 1);

  const dice: BlindRollResult['dice'] = [
    ...normalDice.map((d) => ({
      sides: d.sides,
      value: d.value,
      kind: d.kind,
      ...(d.cancelled ? { cancelled: true } : {}),
    })),
    ...(dreadSides && dreadVal !== undefined
      ? [{ sides: dreadSides, value: dreadVal, kind: 'dread' as const }]
      : []),
  ];

  return {
    dice,
    total,
    label: `${label} (dado físico)`,
    rolledAt: new Date().toISOString(),
    ...(dreadVal !== undefined ? { dreadDieValue: dreadVal } : {}),
    ...(dreadVal === 1 ? { dreadCleared: true } : {}),
    ra,
    rb,
    ...(isCritSuccess ? { isCritSuccess: true } : {}),
    ...(isCritFailure ? { isCritFailure: true } : {}),
  };
}

export interface WhisperOverlayProps {
  className?: string;
}

const CONFIRMATION_TIMEOUT_MS = 4500;

function resolveBlindRollPool(
  sheet: CharacterSheet | null,
  whisper: PlayerWhisper
): { dice: DieStep[]; label: string } {
  const skillDef =
    whisper.skillHint && whisper.skillHint in SKILL_MAP
      ? SKILL_MAP[whisper.skillHint as SkillId]
      : null;

  const attrKey: AttributeKey | null =
    whisper.attrHint && whisper.attrHint in ATTRIBUTES
      ? (whisper.attrHint as AttributeKey)
      : skillDef
        ? skillDef.attribute
        : null;

  if (sheet && skillDef && attrKey) {
    return {
      dice: [sheet.attributes[attrKey], sheet.skills[skillDef.id]],
      label: `${ATTRIBUTES[attrKey].label} + ${skillDef.label}`,
    };
  }

  if (sheet && attrKey) {
    return {
      dice: [sheet.attributes[attrKey]],
      label: ATTRIBUTES[attrKey].label,
    };
  }

  if (whisper.skillHint) {
    const parsedDie = parseDieStep(whisper.skillHint, 'd6');
    if (parsedDie === whisper.skillHint.trim().toLowerCase()) {
      return {
        dice: [parsedDie],
        label: `Rolagem cega (${parsedDie})`,
      };
    }
  }

  if (sheet) {
    return {
      dice: [sheet.attributes.mente, sheet.skills.percepcao],
      label: 'Mente + Percepção',
    };
  }

  return {
    dice: ['d6'],
    label: 'Rolagem secreta',
  };
}

function formatRequestedTest(whisper: PlayerWhisper): string | null {
  const skillDef =
    whisper.skillHint && whisper.skillHint in SKILL_MAP
      ? SKILL_MAP[whisper.skillHint as SkillId]
      : null;
  const attrDef =
    whisper.attrHint && whisper.attrHint in ATTRIBUTES
      ? ATTRIBUTES[whisper.attrHint as AttributeKey]
      : skillDef
        ? ATTRIBUTES[skillDef.attribute]
        : null;

  if (attrDef && skillDef) return `${attrDef.label} + ${skillDef.label}`;
  if (skillDef) return skillDef.label;
  if (attrDef) return attrDef.label;
  return null;
}

export const WhisperOverlay: React.FC<WhisperOverlayProps> = ({ className = '' }) => {
  const { state, session, effectiveRole, whispers } = useCampaignState();
  const { dismissWhisper, submitBlindRoll } = useCampaignActions();
  const [busy, setBusy] = useState(false);
  const [confirmation, setConfirmation] = useState<string | null>(null);
  const [physicalMode, setPhysicalMode] = useState(false);
  const [physicalValues, setPhysicalValues] = useState<string[]>([]);
  const [physicalDread, setPhysicalDread] = useState('');
  const vibratedRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!confirmation) return;
    const timer = window.setTimeout(() => setConfirmation(null), CONFIRMATION_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [confirmation]);

  const activeWhispers = useMemo(() => {
    if (effectiveRole === 'dm' || !session.playerSheetId) return [];
    return whispers.filter(
      (w) => w.targetSheetId === session.playerSheetId && w.dismissed !== true
    );
  }, [effectiveRole, session.playerSheetId, whispers]);

  const boundSheet = useMemo(
    () =>
      session.playerSheetId
        ? state.sheets.find((s) => s.id === session.playerSheetId) ?? null
        : null,
    [session.playerSheetId, state.sheets]
  );

  const current = activeWhispers[0] ?? null;

  // Vibração tátil discreta (40ms, sem som) ao chegar um novo sussurro no celular
  useEffect(() => {
    if (!current || vibratedRef.current.has(current.id)) return;
    vibratedRef.current.add(current.id);
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(40);
      } catch {
        // Sem suporte/permissão de vibração
      }
    }
  }, [current]);

  useEffect(() => {
    setPhysicalMode(false);
    setPhysicalValues([]);
    setPhysicalDread('');
  }, [current?.id]);

  // Portão rígido: nunca exibe no papel DM, nem para observadores sem ficha vinculada
  if (effectiveRole === 'dm' || !session.playerSheetId || typeof document === 'undefined') {
    return null;
  }

  if (!current && !confirmation) {
    return null;
  }

  const handleDismissNote = async () => {
    if (!current || busy) return;
    setBusy(true);
    try {
      await dismissWhisper(current.id);
    } finally {
      setBusy(false);
    }
  };

  const handleBlindRoll = async () => {
    if (!current || busy) return;
    setBusy(true);
    try {
      const { dice, label } = resolveBlindRollPool(boundSheet, current);
      // Executa a rolagem localmente e envia imediatamente ao Mestre — NUNCA exibe nem guarda números no estado do jogador
      const rolled = executeOp2Roll({
        actorName: boundSheet?.name ?? 'Personagem',
        sheetId: boundSheet?.id ?? session.playerSheetId ?? undefined,
        label,
        dice,
        dreadDie: boundSheet?.dreadDie ?? null,
        secret: true,
      });

      const payload: BlindRollResult = {
        dice: rolled.dice.map((d) => ({
          sides: d.sides,
          value: d.value,
          kind: d.kind,
          ...(d.cancelled ? { cancelled: true } : {}),
          ...(d.dropped ? { dropped: true } : {}),
        })),
        total: rolled.total,
        label: rolled.label,
        rolledAt: rolled.timestamp,
        ...(rolled.dreadDieValue !== undefined ? { dreadDieValue: rolled.dreadDieValue } : {}),
        ...(rolled.dreadCleared ? { dreadCleared: true } : {}),
        ra: rolled.ra,
        rb: rolled.rb,
        ...(rolled.isCritSuccess ? { isCritSuccess: true } : {}),
        ...(rolled.isCritFailure ? { isCritFailure: true } : {}),
      };

      await submitBlindRoll(current.id, payload);
      setConfirmation('Rolagem secreta enviada ao Mestre');
    } finally {
      setBusy(false);
    }
  };

  const poolPreview = current && current.kind === 'blind_roll' ? resolveBlindRollPool(boundSheet, current) : null;

  const handlePhysicalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!current || !poolPreview || busy) return;
    const parsed = poolPreview.dice.map((_, i) => Number.parseInt(physicalValues[i] ?? '', 10));
    if (parsed.some((n) => !Number.isFinite(n) || n < 1)) return;
    const dreadStep = boundSheet?.dreadDie ?? null;
    const dreadParsed = dreadStep ? Number.parseInt(physicalDread, 10) : undefined;
    if (dreadStep && (!Number.isFinite(dreadParsed) || (dreadParsed ?? 0) < 1)) return;

    setBusy(true);
    try {
      const payload = buildPhysicalBlindRoll(
        poolPreview.label,
        poolPreview.dice,
        parsed,
        dreadStep,
        dreadParsed
      );
      await submitBlindRoll(current.id, payload);
      setConfirmation('Resultado físico enviado ao Mestre');
    } finally {
      setBusy(false);
    }
  };

  const requestedTest = current ? formatRequestedTest(current) : null;

  return createPortal(
    <div
      className={`no-print fixed bottom-[calc(1.25rem+var(--mobile-nav-h))] left-4 right-4 z-50 sm:right-auto sm:w-[360px] ${className}`.trim()}
      aria-live="polite"
    >
      {current ? (
        <section
          role="region"
          aria-label={
            current.kind === 'blind_roll' ? 'Pedido de rolagem secreta' : 'Sussurro privado do Mestre'
          }
          className={`z-panel z-panel--shadow border-l-[4px] p-4 ${
            current.kind === 'blind_roll' ? 'border-l-z-app2' : 'border-l-z-app'
          }`}
        >
          <div className="flex items-center justify-between gap-2 text-[13px]">
            <div className="flex items-center gap-1.5 font-anton text-[15px] text-z-app">
              {current.kind === 'blind_roll' ? (
                <EyeOff className="h-3.5 w-3.5 shrink-0 text-z-app2" aria-hidden="true" />
              ) : (
                <Lock className="h-3.5 w-3.5 shrink-0 text-z-app" aria-hidden="true" />
              )}
              <span className={current.kind === 'blind_roll' ? 'text-z-app2' : 'text-z-app'}>
                {current.kind === 'blind_roll' ? 'Rolagem secreta' : 'Sussurro do Mestre'}
              </span>
            </div>

            {activeWhispers.length > 1 ? (
              <span className="text-[13px] text-z-ink3 tabular-nums">
                1 de {activeWhispers.length}
              </span>
            ) : (
              <span className="text-[13px] text-z-ink3">Só você vê</span>
            )}
          </div>

          <p className="mt-2 whitespace-pre-wrap text-[14px] leading-relaxed text-z-paper">
            {current.text}
          </p>

          {current.kind === 'blind_roll' && requestedTest ? (
            <p className="mt-1.5 text-[13px] text-z-ink3">
              Teste pedido: <span className="text-z-ink2">{requestedTest}</span>
            </p>
          ) : null}

          <div className="mt-3.5 space-y-2">
            {current.kind === 'blind_roll' ? (
              <>
                {!physicalMode ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleBlindRoll()}
                    className="z-btn-primary ctl-lg w-full gap-2"
                  >
                    <Dices className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{busy ? 'Rolando…' : 'Rolar às cegas'}</span>
                  </button>
                ) : poolPreview ? (
                  <form onSubmit={(e) => void handlePhysicalSubmit(e)} className="space-y-2 border-t-2 border-z-rule pt-2.5">
                    <p className="font-typewriter text-[13px] text-z-ink2">
                      Informe os valores dos seus dados físicos ({poolPreview.dice.join(' + ')}
                      {boundSheet?.dreadDie ? ` + Pavor ${boundSheet.dreadDie}` : ''}):
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {poolPreview.dice.map((step, idx) => (
                        <label key={`${step}-${idx}`} className="flex flex-col gap-1 font-anton text-[13px] text-z-ink3">
                          <span>{step}</span>
                          <input
                            type="number"
                            inputMode="numeric"
                            min={1}
                            max={DIE_SIDES[step]}
                            required
                            value={physicalValues[idx] ?? ''}
                            onChange={(e) =>
                              setPhysicalValues((prev) => {
                                const next = [...prev];
                                next[idx] = e.target.value;
                                return next;
                              })
                            }
                            className="z-input w-16 px-2 py-1 text-center text-[16px] tabular-nums"
                          />
                        </label>
                      ))}
                      {boundSheet?.dreadDie ? (
                        <label className="flex flex-col gap-1 font-anton text-[13px] text-z-app2">
                          <span>Pavor {boundSheet.dreadDie}</span>
                          <input
                            type="number"
                            inputMode="numeric"
                            min={1}
                            max={DIE_SIDES[boundSheet.dreadDie]}
                            required
                            value={physicalDread}
                            onChange={(e) => setPhysicalDread(e.target.value)}
                            className="z-input w-20 border-z-app2 px-2 py-1 text-center text-[16px] tabular-nums"
                          />
                        </label>
                      ) : null}
                    </div>
                    <button type="submit" disabled={busy} className="z-btn-primary ctl-md w-full">
                      {busy ? 'Enviando…' : 'Enviar resultado ao Mestre'}
                    </button>
                  </form>
                ) : null}
                <button
                  type="button"
                  onClick={() => setPhysicalMode((v) => !v)}
                  className="z-btn-ghost ctl-sm w-full"
                >
                  {physicalMode ? 'Voltar para rolagem digital' : 'Usei dado físico na mesa'}
                </button>
              </>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleDismissNote()}
                className="z-btn ctl-md w-full gap-1.5"
              >
                <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{busy ? 'Confirmando…' : 'Entendido'}</span>
              </button>
            )}
          </div>
        </section>
      ) : confirmation ? (
        <div
          role="status"
          className="z-panel z-panel--shadow flex items-center justify-between gap-3 border-l-[4px] border-l-z-app px-4 py-3 text-[13px] text-z-paper"
        >
          <div className="flex items-center gap-2">
            <EyeOff className="h-4 w-4 shrink-0 text-z-app" aria-hidden="true" />
            <span>{confirmation}</span>
          </div>
          <button
            type="button"
            onClick={() => setConfirmation(null)}
            aria-label="Fechar confirmação"
            className="z-btn-ghost flex h-7 w-7 shrink-0 items-center justify-center p-0"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </div>,
    document.body
  );
};
