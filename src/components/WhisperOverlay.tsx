import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Dices, EyeOff, Lock, X } from 'lucide-react';
import { ATTRIBUTES, SKILL_MAP, executeOp2Roll, parseDieStep } from '../lib/op2-rules';
import { useCampaignState, useCampaignActions } from '../lib/store';
import type { AttributeKey, BlindRollResult, CharacterSheet, DieStep, PlayerWhisper, SkillId } from '../types';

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

  // Portão rígido: nunca exibe no papel DM, nem para observadores sem ficha vinculada
  if (effectiveRole === 'dm' || !session.playerSheetId || typeof document === 'undefined') {
    return null;
  }

  const current = activeWhispers[0] ?? null;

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

          <div className="mt-3.5">
            {current.kind === 'blind_roll' ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleBlindRoll()}
                className="z-btn-primary ctl-lg w-full gap-2"
              >
                <Dices className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{busy ? 'Rolando…' : 'Rolar às cegas'}</span>
              </button>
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
