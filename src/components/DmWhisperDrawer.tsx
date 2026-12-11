import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Clock,
  Dices,
  EyeOff,
  Lock,
  MessageSquare,
  Send,
  X,
} from 'lucide-react';
import { ATTRIBUTES, SKILLS, SKILL_MAP } from '../lib/op2-rules';
import { useCampaign } from '../lib/store';
import type { AttributeKey, PlayerWhisper, PlayerWhisperKind, SkillId } from '../types';

export interface DmWhisperDrawerProps {
  open: boolean;
  onClose: () => void;
  /** Opcional: pré-seleciona o PJ destinatário ao abrir */
  initialSheetId?: string;
}

export interface DmWhisperButtonProps {
  /** Opcional: se informado, delega a abertura ao componente pai em vez de renderizar a gaveta internamente */
  onClick?: () => void;
  className?: string;
}

const BLIND_ROLL_PRESETS: readonly { label: string; skill: SkillId; attr: AttributeKey }[] = [
  { label: 'Percepção', skill: 'percepcao', attr: 'mente' },
  { label: 'Intuição', skill: 'intuicao', attr: 'emocao' },
  { label: 'Inspecionar', skill: 'inspecionar', attr: 'mente' },
  { label: 'Disciplina', skill: 'disciplina', attr: 'emocao' },
  { label: 'Furtividade', skill: 'furtividade', attr: 'fisico' },
  { label: 'Bruxaria', skill: 'bruxaria', attr: 'mente' },
] as const;

function formatClockTime(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

function describeHint(attrHint?: string, skillHint?: string): string {
  const skillDef = skillHint && skillHint in SKILL_MAP ? SKILL_MAP[skillHint as SkillId] : null;
  const attrDef =
    attrHint && attrHint in ATTRIBUTES
      ? ATTRIBUTES[attrHint as AttributeKey]
      : skillDef
        ? ATTRIBUTES[skillDef.attribute]
        : null;

  if (attrDef && skillDef) return `${attrDef.label} + ${skillDef.label}`;
  if (skillDef) return skillDef.label;
  if (attrDef) return attrDef.label;
  return '';
}

export const DmWhisperDrawer: React.FC<DmWhisperDrawerProps> = ({
  open,
  onClose,
  initialSheetId,
}) => {
  const { rawState, effectiveRole, whispers, sendWhisper } = useCampaign();

  const [targetSheetId, setTargetSheetId] = useState<string>(
    initialSheetId || rawState.sheets[0]?.id || ''
  );
  const [kind, setKind] = useState<PlayerWhisperKind>('note');
  const [text, setText] = useState<string>('');
  const [skillHint, setSkillHint] = useState<string>('percepcao');
  const [attrHint, setAttrHint] = useState<string>('');
  const [sending, setSending] = useState<boolean>(false);
  const [sentFeedback, setSentFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (initialSheetId) {
      setTargetSheetId(initialSheetId);
    } else if (!targetSheetId && rawState.sheets[0]?.id) {
      setTargetSheetId(rawState.sheets[0].id);
    }
  }, [open, initialSheetId, rawState.sheets, targetSheetId]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const sheetById = useMemo(
    () => new Map(rawState.sheets.map((s) => [s.id, s])),
    [rawState.sheets]
  );

  const selectedSheet = sheetById.get(targetSheetId) ?? rawState.sheets[0] ?? null;

  const dicePreview = useMemo(() => {
    if (kind !== 'blind_roll' || !selectedSheet) return null;
    const skillDef = skillHint && skillHint in SKILL_MAP ? SKILL_MAP[skillHint as SkillId] : null;
    const resolvedAttrKey: AttributeKey | null =
      attrHint && attrHint in ATTRIBUTES
        ? (attrHint as AttributeKey)
        : skillDef
          ? skillDef.attribute
          : null;

    const parts: string[] = [];
    if (resolvedAttrKey) {
      parts.push(`${ATTRIBUTES[resolvedAttrKey].label} (${selectedSheet.attributes[resolvedAttrKey]})`);
    }
    if (skillDef) {
      parts.push(`${skillDef.label} (${selectedSheet.skills[skillDef.id]})`);
    }
    if (parts.length === 0) {
      parts.push(`Mente (${selectedSheet.attributes.mente})`, `Percepção (${selectedSheet.skills.percepcao})`);
    }
    if (selectedSheet.dreadDie) {
      parts.push(`Pavor ${selectedSheet.dreadDie}`);
    }
    return parts.join(' + ');
  }, [kind, selectedSheet, attrHint, skillHint]);

  // Portão rígido anti-spoiler: nunca renderiza fora do papel real de Mestre
  if (!open || effectiveRole !== 'dm' || typeof document === 'undefined') {
    return null;
  }

  const hintLabel = kind === 'blind_roll' ? describeHint(attrHint || undefined, skillHint || undefined) : '';
  const effectivePromptText =
    text.trim() ||
    (kind === 'blind_roll'
      ? hintLabel
        ? `O Mestre pediu uma rolagem secreta de ${hintLabel}.`
        : 'O Mestre pediu uma rolagem secreta.'
      : '');
  const canSubmit = Boolean(selectedSheet && effectivePromptText && !sending);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSheet || !effectivePromptText || sending) return;

    setSending(true);
    setSentFeedback(null);
    const created = await sendWhisper({
      targetSheetId: selectedSheet.id,
      kind,
      text: effectivePromptText,
      ...(kind === 'blind_roll' && skillHint ? { skillHint } : {}),
      ...(kind === 'blind_roll' && attrHint ? { attrHint } : {}),
    });
    setSending(false);

    if (created) {
      setText('');
      setSentFeedback(
        kind === 'blind_roll'
          ? `Pedido de rolagem cega enviado para ${selectedSheet.name}.`
          : `Recado privado enviado para ${selectedSheet.name}.`
      );
    }
  };

  const renderWhisperRow = (w: PlayerWhisper) => {
    const target = sheetById.get(w.targetSheetId);
    const targetName = target
      ? target.alias
        ? `${target.name} (${target.alias})`
        : target.name
      : w.targetSheetId;
    const hint = describeHint(w.attrHint, w.skillHint);
    const result = w.blindRollResult;

    return (
      <li key={w.id} className="border-b border-line-subtle py-3 last:border-b-0">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
          <div className="flex min-w-0 items-center gap-2">
            <span className="truncate font-medium text-ink">{targetName}</span>
            <span className="text-ink-faint" aria-hidden="true">
              ·
            </span>
            <span
              className={
                w.kind === 'blind_roll' ? 'font-ui font-semibold text-valgris-bright' : 'text-ink-muted'
              }
            >
              {w.kind === 'blind_roll' ? 'Rolagem cega' : 'Recado'}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-2 text-[13px] tabular-nums">
            {result ? (
              <span className="inline-flex items-center gap-1 font-ui font-semibold text-brass">
                <Dices className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Rolado</span>
              </span>
            ) : w.dismissed ? (
              <span className="inline-flex items-center gap-1 text-ink-muted">
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Lido</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-brass">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Aguardando</span>
              </span>
            )}
            <span className="text-ink-faint">{formatClockTime(w.createdAt)}</span>
          </div>
        </div>

        <p className="mt-1.5 whitespace-pre-wrap text-[14px] leading-relaxed text-ink-secondary">
          {w.text}
        </p>

        {hint ? (
          <p className="mt-1 text-[13px] text-ink-muted">Teste: {hint}</p>
        ) : null}

        {result ? (
          <div className="mt-2.5 border-l-2 border-brass bg-brass-wash px-3 py-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[13px] font-medium text-brass">
                <EyeOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Só Mestre · {result.label}</span>
              </div>
              <div className="flex items-baseline gap-2">
                {result.isCritSuccess ? (
                  <span className="font-ui text-[13px] font-semibold text-brass">
                    Crítico
                  </span>
                ) : null}
                {result.isCritFailure ? (
                  <span className="font-ui text-[13px] font-semibold text-crimson-text">
                    Falha Crítica
                  </span>
                ) : null}
                <span className="font-display text-[20px] font-semibold leading-none text-ink tabular-nums">
                  {result.total}
                </span>
              </div>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              {result.dice.map((die, idx) => {
                const isDread = die.kind === 'dread';
                const muted = die.cancelled || die.dropped;
                return (
                  <span
                    key={`${w.id}-die-${idx}`}
                    className={`inline-flex items-center gap-1 rounded-[4px] border px-2 py-0.5 font-ui text-[13px] font-semibold tabular-nums ${
                      isDread
                        ? 'border-crimson-line bg-crimson-wash text-crimson-text'
                        : muted
                          ? 'border-line-subtle bg-void/80 text-ink-faint line-through'
                          : 'border-line bg-void/90 text-ink'
                    }`}
                  >
                    <span>{isDread ? `Pavor d${die.sides}` : `d${die.sides}`}</span>
                    <span>{die.value}</span>
                  </span>
                );
              })}
            </div>

            {result.dreadCleared ? (
              <p className="mt-1.5 text-[13px] text-brass">
                Dado de Pavor rolou 1 — efeito encerrado (avise o jogador quando julgar oportuno).
              </p>
            ) : null}
          </div>
        ) : null}
      </li>
    );
  };

  return createPortal(
    <div
      className="no-print fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-[4px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dm-whisper-drawer-title"
      onClick={onClose}
    >
      <div
        className="dossier-frame dossier-drawer-surface animate-dossier-in flex h-full w-full max-w-md flex-col rounded-none border-y-0 border-r-0"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabeçalho */}
        <div className="flex items-start justify-between gap-3 px-5 pb-4 pt-5">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2
                id="dm-whisper-drawer-title"
                className="font-display text-[20px] font-semibold leading-tight text-ink"
              >
                Sussurros Privados
              </h2>
              <span className="inline-flex items-center gap-1 rounded-[4px] border border-brass-line bg-brass-wash px-2 py-0.5 font-ui text-[13px] font-semibold text-brass">
                <Lock className="h-3 w-3" aria-hidden="true" />
                <span>Só DM</span>
              </span>
            </div>
            <p className="mt-1 text-[13px] text-ink-muted">
              Isolado por jogador · resultados cegos só aparecem aqui.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar sussurros privados"
            className="btn-ghost flex h-8 w-8 shrink-0 items-center justify-center text-ink-muted"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="dossier-rule" />

        {/* Corpo rolável */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            {/* Destinatário */}
            <div>
              <span className="block text-[13px] text-ink-muted">Destinatário (1 PJ)</span>
              <div
                className="mt-1.5 flex flex-wrap gap-1.5"
                role="radiogroup"
                aria-label="Escolher personagem destinatário"
              >
                {rawState.sheets.map((sheet) => {
                  const active = selectedSheet?.id === sheet.id;
                  return (
                    <button
                      key={sheet.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setTargetSheetId(sheet.id)}
                      className={`r3-tg ${
                        active
                          ? 'border-brass-line bg-brass-wash text-ink'
                          : 'text-ink-secondary'
                      }`}
                    >
                      {sheet.alias ? `${sheet.name} (${sheet.alias})` : sheet.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tipo */}
            <div>
              <span className="block text-[13px] text-ink-muted">Tipo</span>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  aria-pressed={kind === 'note'}
                  onClick={() => setKind('note')}
                  className={`r3-tg h-9 justify-center ${
                    kind === 'note'
                      ? 'border-brass-line bg-brass-wash text-ink'
                      : 'text-ink-secondary'
                  }`}
                >
                  <MessageSquare className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Recado privado</span>
                </button>
                <button
                  type="button"
                  aria-pressed={kind === 'blind_roll'}
                  onClick={() => setKind('blind_roll')}
                  className={`r3-tg h-9 justify-center ${
                    kind === 'blind_roll'
                      ? 'border-valgris-line bg-valgris-wash text-valgris-bright'
                      : 'text-ink-secondary'
                  }`}
                >
                  <EyeOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Pedir rolagem cega</span>
                </button>
              </div>
            </div>

            {/* Preset de Perícia/Atributo (quando rolagem cega) */}
            {kind === 'blind_roll' ? (
              <div className="space-y-3 border-l-2 border-valgris-line pl-3">
                <div>
                  <span className="block text-[13px] text-ink-muted">Atalhos de teste</span>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {BLIND_ROLL_PRESETS.map((preset) => {
                      const active = skillHint === preset.skill && (!attrHint || attrHint === preset.attr);
                      return (
                        <button
                          key={preset.skill}
                          type="button"
                          onClick={() => {
                            setSkillHint(preset.skill);
                            setAttrHint(preset.attr);
                          }}
                          className={`r3-tg ${
                            active
                              ? 'border-valgris-line bg-valgris-wash text-valgris-bright'
                              : 'text-ink-secondary'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label
                      htmlFor="dm-whisper-attr"
                      className="block text-[13px] text-ink-muted"
                    >
                      Atributo
                    </label>
                    <select
                      id="dm-whisper-attr"
                      value={attrHint}
                      onChange={(e) => setAttrHint(e.target.value)}
                      className="dossier-input mt-1 w-full px-2.5 py-1.5 text-[13px]"
                    >
                      <option value="">Padrão da perícia</option>
                      {Object.values(ATTRIBUTES).map((a) => (
                        <option key={a.key} value={a.key}>
                          {a.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="dm-whisper-skill"
                      className="block text-[13px] text-ink-muted"
                    >
                      Perícia
                    </label>
                    <select
                      id="dm-whisper-skill"
                      value={skillHint}
                      onChange={(e) => setSkillHint(e.target.value)}
                      className="dossier-input mt-1 w-full px-2.5 py-1.5 text-[13px]"
                    >
                      <option value="">Só atributo</option>
                      {SKILLS.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {dicePreview && selectedSheet ? (
                  <p className="text-[13px] text-ink-muted tabular-nums">
                    Parada de <span className="text-ink-secondary">{selectedSheet.name}</span>:{' '}
                    <span className="text-ink">{dicePreview}</span>
                  </p>
                ) : null}
              </div>
            ) : null}

            {/* Mensagem */}
            <div>
              <label
                htmlFor="dm-whisper-text"
                className="block text-[13px] text-ink-muted"
              >
                {kind === 'blind_roll' ? 'Instrução ao jogador (opcional)' : 'Mensagem privada'}
              </label>
              <textarea
                id="dm-whisper-text"
                rows={3}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={
                  kind === 'blind_roll'
                    ? 'Ex.: Algo se move atrás das tapeçarias. Role sem saber o resultado…'
                    : 'Ex.: Só você percebe a marca de giz no batente da porta.'
                }
                className="dossier-input mt-1.5 w-full resize-none px-3 py-2 text-[14px] leading-relaxed"
              />
            </div>

            {sentFeedback ? (
              <p
                role="status"
                aria-live="polite"
                className="border-l-2 border-brass bg-brass-wash px-3 py-2 text-[13px] text-brass"
              >
                {sentFeedback}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={!canSubmit}
              className="btn-primary ctl-lg w-full gap-2"
            >
              <Send className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {sending
                  ? 'Enviando…'
                  : kind === 'blind_roll'
                    ? 'Pedir rolagem cega'
                    : 'Enviar recado privado'}
              </span>
            </button>
          </form>

          <div className="dossier-rule my-5" />

          {/* Histórico enviado e resultados cegos */}
          <div>
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="r3-ribbon">Enviados &amp; Resultados</h3>
              <span className="text-[13px] text-ink-muted tabular-nums">
                {whispers.length}
              </span>
            </div>

            {whispers.length === 0 ? (
              <p className="py-4 text-[13px] text-ink-muted">
                Nenhum sussurro enviado nesta campanha ainda.
              </p>
            ) : (
              <ul className="divide-y divide-line-subtle">
                {whispers.map(renderWhisperRow)}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

export const DmWhisperButton: React.FC<DmWhisperButtonProps> = ({ onClick, className = '' }) => {
  const { effectiveRole, whispers } = useCampaign();
  const [open, setOpen] = useState(false);
  const [seenResultCount, setSeenResultCount] = useState(0);

  const blindResultCount = useMemo(
    () => whispers.filter((w) => Boolean(w.blindRollResult)).length,
    [whispers]
  );

  useEffect(() => {
    if (open) {
      setSeenResultCount(blindResultCount);
    }
  }, [open, blindResultCount]);

  if (effectiveRole !== 'dm') {
    return null;
  }

  const unreadResults = Math.max(0, blindResultCount - seenResultCount);

  const handlePress = () => {
    if (onClick) {
      onClick();
      return;
    }
    setOpen(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handlePress}
        aria-label={
          unreadResults > 0
            ? `Sussurros privados (${unreadResults} resultado${unreadResults > 1 ? 's' : ''} novo${unreadResults > 1 ? 's' : ''})`
            : 'Abrir sussurros privados do Mestre'
        }
        title="Sussurros privados e rolagens cegas (Só DM)"
        className={`btn-ghost relative inline-flex h-8 items-center gap-1.5 rounded-[4px] px-2.5 text-[13px] font-medium text-ink-secondary ${className}`.trim()}
      >
        <EyeOff className="h-3.5 w-3.5 shrink-0 text-brass" aria-hidden="true" />
        <span className="hidden lg:inline">Sussurros</span>
        {unreadResults > 0 ? (
          <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-[4px] bg-brass-wash px-1 font-ui text-[13px] font-semibold leading-none text-brass tabular-nums">
            {unreadResults}
          </span>
        ) : null}
      </button>

      {!onClick ? <DmWhisperDrawer open={open} onClose={() => setOpen(false)} /> : null}
    </>
  );
};
