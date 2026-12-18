import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { EyeOff, Eye, QrCode } from 'lucide-react';
import { QrCodeSvg } from '../../components/QrCodeSvg';
import { buildDisplayModel } from '../../lib/display-view';
import { useCampaignState } from '../../lib/store';

const HexMapScene = lazy(() =>
  import('../hexcrawl/Scene3D/HexMapScene').then((m) => ({ default: m.HexMapScene }))
);

/** Tela da mesa: mapa, atmosfera e faixa de combate, sem nenhum controle de edição. */
export const DisplayView: React.FC = () => {
  const { state, loading } = useCampaignState();
  const model = useMemo(() => buildDisplayModel(state), [state]);
  const [curtain, setCurtain] = useState(false);
  const [showCurtainQr, setShowCurtainQr] = useState(false);
  const tableJoinUrl = useMemo(() => {
    if (typeof window === 'undefined') return '';
    return `${window.location.origin}/`;
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCurtain(false);
      else if (e.key.toLowerCase() === 'c' && !e.metaKey && !e.ctrlKey && !e.altKey) setCurtain((v) => !v);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (curtain) {
    return (
      <main
        aria-label="Tela calma"
        className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-z-black px-6 text-center"
      >
        <p className="font-gothic text-[clamp(48px,10vw,120px)] leading-none text-z-paper">{model.title}</p>
        <p className="font-typewriter text-[18px] text-z-ink3">um momento…</p>
        {showCurtainQr && tableJoinUrl ? (
          <div className="flex flex-col items-center gap-2 border-[3px] border-z-paper bg-surface p-4">
            <QrCodeSvg value={tableJoinUrl} size={184} label="QR Code para entrar na mesa" />
            <p className="font-typewriter text-[13px] text-z-ink2">Aponte a câmera para abrir sua ficha</p>
          </div>
        ) : null}
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button type="button" onClick={() => setCurtain(false)} className="z-btn ctl-lg gap-2">
            <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
            Mostrar a mesa
          </button>
          <button
            type="button"
            aria-pressed={showCurtainQr}
            onClick={() => setShowCurtainQr((v) => !v)}
            className={`z-btn ctl-lg gap-2 ${showCurtainQr ? 'is-active' : ''}`}
          >
            <QrCode className="h-4 w-4 shrink-0" aria-hidden="true" />
            {showCurtainQr ? 'Ocultar QR' : 'QR da mesa'}
          </button>
        </div>
      </main>
    );
  }

  return (
    <main aria-label="Tela da mesa" className="relative h-dvh w-full overflow-hidden bg-z-black">
      <header className="absolute inset-x-0 top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b-[3px] border-z-paper bg-z-black/90 px-4 py-2.5">
        <h1 className="font-anton text-[22px] uppercase leading-none tracking-[0.04em] text-z-paper">{model.title}</h1>
        <div className="flex items-center gap-2">
          <span className="z-tag--outline">{model.atmosphereLabel}</span>
          <button type="button" onClick={() => setCurtain(true)} className="z-btn ctl-md gap-2" aria-keyshortcuts="C">
            <EyeOff className="h-4 w-4 shrink-0" aria-hidden="true" />
            Cortina
          </button>
        </div>
      </header>

      {loading ? (
        <p role="status" className="absolute inset-0 flex items-center justify-center font-typewriter text-[16px] text-z-ink3">
          Carregando…
        </p>
      ) : (
        <Suspense fallback={<p role="status" className="absolute inset-0 flex items-center justify-center font-typewriter text-z-ink3">Carregando mapa…</p>}>
          <HexMapScene
            map={model.map}
            isGmView={false}
            selectedKey={null}
            showLabels
            suppressHtml={false}
            cameraResetTick={0}
            onSelectHex={() => undefined}
          />
        </Suspense>
      )}

      {model.combat || model.party.length > 0 ? (
        <section
          aria-label="Grupo e combate"
          className="absolute inset-x-0 bottom-0 z-20 flex flex-wrap items-center gap-x-6 gap-y-2 border-t-[3px] border-z-paper bg-z-black/90 px-4 py-3"
        >
          {model.combat ? (
            <p className="font-anton text-[22px] uppercase leading-none tracking-[0.04em] text-z-app">
              Rodada {model.combat.round} · {model.combat.phase}
              <span className="ml-3 font-typewriter text-[14px] normal-case tracking-normal text-z-ink2">
                {model.combat.foes} {model.combat.foes === 1 ? 'oponente' : 'oponentes'}
              </span>
            </p>
          ) : null}
          <ul className="flex flex-wrap gap-x-5 gap-y-1 font-typewriter text-[15px] text-z-ink2">
            {model.party.map((p) => (
              <li key={p.id}>
                <span className="text-z-paper">{p.name}</span> PV {p.pv}/{p.pvMax}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  );
};
