import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Castle, Compass, ExternalLink, Eye, EyeOff, FileText, Monitor, QrCode, X } from 'lucide-react';
import { DEFAULT_TABLE_DISPLAY, displayUrl } from '../lib/display-view';
import { useCampaign } from '../lib/store';
import { useEscapeKey } from '../lib/useEscapeKey';
import type { TableDisplayScene, TableDisplayState } from '../types';

interface TvControlModalProps {
  open: boolean;
  onClose: () => void;
}

/** Controle remoto do Modo TV (Stage → Enviar + Cortina em 1 clique, só Mestre). */
export const TvControlModal: React.FC<TvControlModalProps> = ({ open, onClose }) => {
  const { rawState, effectiveRole, updateCampaign } = useCampaign();
  const live: TableDisplayState = rawState.meta.tableDisplay ?? DEFAULT_TABLE_DISPLAY;

  const [draftScene, setDraftScene] = useState<TableDisplayScene>(live.scene);
  const [draftTitle, setDraftTitle] = useState(live.cardTitle ?? '');
  const [draftSubtitle, setDraftSubtitle] = useState(live.cardSubtitle ?? '');
  const [draftQr, setDraftQr] = useState(Boolean(live.showCurtainQr));
  const [draftOverscan, setDraftOverscan] = useState(Boolean(live.overscan));
  const [sentNotice, setSentNotice] = useState<string | null>(null);

  useEscapeKey(onClose, open);

  useEffect(() => {
    if (!open) return;
    setDraftScene(live.scene);
    setDraftTitle(live.cardTitle ?? '');
    setDraftSubtitle(live.cardSubtitle ?? '');
    setDraftQr(Boolean(live.showCurtainQr));
    setDraftOverscan(Boolean(live.overscan));
    setSentNotice(null);
  }, [open, live.scene, live.cardTitle, live.cardSubtitle, live.showCurtainQr, live.overscan]);

  if (!open || effectiveRole !== 'dm' || typeof document === 'undefined') return null;

  const pushDisplay = async (next: TableDisplayState, label: string) => {
    await updateCampaign((prev) => ({
      ...prev,
      meta: { ...prev.meta, tableDisplay: next },
    }));
    setSentNotice(label);
    window.setTimeout(() => setSentNotice(null), 2400);
  };

  const handleToggleCurtain = () => {
    const nextCurtain = !live.curtain;
    void pushDisplay(
      { ...live, curtain: nextCurtain, showCurtainQr: draftQr, overscan: draftOverscan },
      nextCurtain ? 'Cortina baixada na TV.' : 'TV revelada para a mesa.'
    );
  };

  const handleStageSend = (e: React.FormEvent) => {
    e.preventDefault();
    void pushDisplay(
      {
        curtain: false,
        scene: draftScene,
        cardTitle: draftTitle.trim() || undefined,
        cardSubtitle: draftSubtitle.trim() || undefined,
        showCurtainQr: draftQr,
        overscan: draftOverscan,
      },
      'Cena enviada para a TV.'
    );
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="tv-control-title"
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="z-panel z-panel--shadow w-full max-w-lg p-5">
        <div className="flex items-start justify-between gap-3 border-b-[3px] border-z-rule pb-3">
          <div className="flex items-center gap-2.5">
            <Monitor className="h-5 w-5 shrink-0 text-z-app" aria-hidden="true" />
            <div>
              <h2 id="tv-control-title" className="z-title text-[28px] leading-none text-z-paper">
                controle da tv
              </h2>
              <p className="mt-1 font-typewriter text-[13px] text-z-ink3">
                Prepare aqui e envie sem spoilers para a janela da mesa.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar controle da TV"
            className="z-btn-ghost flex h-9 w-9 shrink-0 items-center justify-center p-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Estado atual + Cortina remota em 1 clique */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-2 border-z-rule bg-z-black p-3">
          <div className="font-typewriter text-[13px] text-z-ink2">
            No ar:{' '}
            <span className="font-anton text-[15px] uppercase text-z-app">
              {live.curtain
                ? 'Cortina fechada'
                : live.scene === 'castle'
                  ? 'Castelo'
                  : live.scene === 'card'
                    ? live.cardTitle || 'Cartão de cena'
                    : 'Mapa 3D'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleToggleCurtain}
              aria-pressed={live.curtain}
              className={`z-btn ctl-md gap-1.5 ${live.curtain ? 'border-z-app2 bg-z-app2 text-z-black' : ''}`}
            >
              {live.curtain ? (
                <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <EyeOff className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span>{live.curtain ? 'Abrir TV' : 'Cortina'}</span>
            </button>
            <a
              href={displayUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="z-btn ctl-md gap-1.5"
              title="Abrir rota da TV (?view=display) em nova aba"
            >
              <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Abrir TV</span>
            </a>
          </div>
        </div>

        {/* Stage → Enviar */}
        <form onSubmit={handleStageSend} className="mt-4 space-y-4">
          <div className="space-y-1.5">
            <span className="block font-anton text-[14px] uppercase text-z-ink3">Cena a exibir</span>
            <div role="group" aria-label="Tipo de cena da TV" className="grid grid-cols-3 gap-2">
              {(
                [
                  ['map', 'Mapa 3D', Compass],
                  ['castle', 'Castelo', Castle],
                  ['card', 'Cartão', FileText],
                ] as const
              ).map(([id, label, Icon]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={draftScene === id}
                  onClick={() => setDraftScene(id)}
                  className={`z-btn ctl-md gap-1.5 ${draftScene === id ? 'is-active' : ''}`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>

          {draftScene === 'card' ? (
            <div className="space-y-2.5 border-2 border-z-rule bg-z-black p-3">
              <label className="block font-typewriter text-[13px] text-z-ink3">
                Título do local ou cena
                <input
                  type="text"
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  placeholder="Ex.: Abadia de Saint-Dié"
                  className="z-input mt-1 w-full px-3 py-1.5 text-[15px]"
                />
              </label>
              <label className="block font-typewriter text-[13px] text-z-ink3">
                Clima / subtítulo (opcional)
                <input
                  type="text"
                  value={draftSubtitle}
                  onChange={(e) => setDraftSubtitle(e.target.value)}
                  placeholder="Ex.: Crepúsculo · Nevoeiro espesso sobre o vale"
                  className="z-input mt-1 w-full px-3 py-1.5 text-[14px]"
                />
              </label>
            </div>
          ) : null}

          <div className="flex flex-wrap gap-4 font-typewriter text-[13px] text-z-ink2">
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={draftQr}
                onChange={(e) => setDraftQr(e.target.checked)}
                className="h-4 w-4 accent-z-app"
              />
              <QrCode className="h-3.5 w-3.5 text-z-ink3" aria-hidden="true" />
              <span>Mostrar QR da mesa na Cortina</span>
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={draftOverscan}
                onChange={(e) => setDraftOverscan(e.target.checked)}
                className="h-4 w-4 accent-z-app"
              />
              <span>Margem segura (overscan 3%)</span>
            </label>
          </div>

          {sentNotice ? (
            <p role="status" className="font-typewriter text-[13px] text-z-ok">
              {sentNotice}
            </p>
          ) : null}

          <div className="flex items-center justify-end gap-2 border-t-[2px] border-z-rule pt-3">
            <button type="button" onClick={onClose} className="z-btn-ghost ctl-md">
              Fechar
            </button>
            <button type="submit" className="z-btn-primary ctl-md">
              Enviar para a TV
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};
