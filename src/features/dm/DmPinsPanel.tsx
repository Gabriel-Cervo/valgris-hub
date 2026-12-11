import React, { useEffect, useMemo, useState } from 'react';
import { Check, Copy, KeyRound, Lock, X } from 'lucide-react';
import { MIN_PIN_LENGTH, buildCampaignLinks, isWeakPin } from '../../lib/auth';
import type { AuthSession, CharacterSheet } from '../../types';

interface DmPinsPanelProps {
  open: boolean;
  session: AuthSession;
  sheets: CharacterSheet[];
  playerPins: Record<string, string>;
  onSetPlayerPin: (sheetId: string, pin: string) => void;
  onClose: () => void;
}

export const DmPinsPanel: React.FC<DmPinsPanelProps> = ({
  open,
  session,
  sheets,
  playerPins,
  onSetPlayerPin,
  onClose,
}) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const links = useMemo(
    () =>
      buildCampaignLinks(
        session.slug,
        session.gmSecret,
        sheets,
        playerPins,
        session.mode
      ),
    [session.slug, session.gmSecret, sheets, playerPins, session.mode]
  );

  if (!open) return null;

  const copy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dm-pins-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="z-panel z-panel--shadow w-full max-w-xl p-6"
      >
        <div className="flex items-start justify-between gap-3 border-b-2 border-z-paper pb-3.5">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 shrink-0 text-z-app" aria-hidden="true" />
            <h2 id="dm-pins-title" className="z-title text-[24px] leading-none text-z-paper">
              PINs e links dos jogadores
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="z-btn-ghost flex h-8 w-8 items-center justify-center p-0"
            aria-label="Fechar painel de PINs"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-3 font-typewriter text-[13px] leading-relaxed text-z-ink2">
          Defina um PIN opcional para proteger a edição da ficha de cada jogador. Os links já
          vinculam o personagem em visão sanitizada, sem spoilers.
        </p>

        <div className="mt-4 divide-y divide-z-rule border-y-2 border-z-rule">
          {links.playerLinks.map((pl) => (
            <div
              key={pl.sheetId}
              className="flex flex-wrap items-center justify-between gap-3 py-3"
            >
              <div className="min-w-[140px]">
                <div className="font-anton text-[15px] uppercase tracking-[0.03em] text-z-paper">
                  {pl.name}
                </div>
                {pl.playerName ? (
                  <div className="font-typewriter text-[12px] text-z-ink3">
                    Jogador: {pl.playerName}
                  </div>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Lock
                    className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-z-ink3"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    inputMode="numeric"
                    spellCheck={false}
                    value={playerPins[pl.sheetId] ?? ''}
                    onChange={(e) => onSetPlayerPin(pl.sheetId, e.target.value)}
                    placeholder="Sem PIN…"
                    aria-label={`PIN de ${pl.name}`}
                    aria-invalid={isWeakPin(playerPins[pl.sheetId] ?? '') ? true : undefined}
                    aria-describedby={`pin-hint-${pl.sheetId}`}
                    className="z-input w-28 py-1.5 pl-8 pr-2.5 text-[13px] tabular-nums"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => void copy(pl.sheetId, pl.url)}
                  className="z-btn ctl-md gap-1.5"
                >
                  {copiedKey === pl.sheetId ? (
                    <Check className="h-3.5 w-3.5 shrink-0 text-[#35e06a]" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span className="btn-swap-label">
                    <span className={copiedKey === pl.sheetId ? 'invisible' : ''}>Copiar link</span>
                    <span className={copiedKey === pl.sheetId ? '' : 'invisible'}>Copiado</span>
                  </span>
                </button>
                {isWeakPin(playerPins[pl.sheetId] ?? '') ? (
                    <p
                      id={`pin-hint-${pl.sheetId}`}
                      role="status"
                      className="basis-full text-[13px] text-z-app2"
                    >
                      Use {MIN_PIN_LENGTH} dígitos ou mais
                    </p>
                  ) : null}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={() => void copy('public', links.generalPlayerUrl)}
            className="z-btn-ghost ctl-md gap-1.5"
          >
            {copiedKey === 'public' ? (
              <Check className="h-3.5 w-3.5 shrink-0 text-[#35e06a]" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            <span className="btn-swap-label">
              <span className={copiedKey === 'public' ? 'invisible' : ''}>
                Copiar link geral (observador)
              </span>
              <span className={copiedKey === 'public' ? '' : 'invisible'}>Link geral copiado</span>
            </span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="z-btn ctl-md"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
