import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { Castle, Eye, EyeOff, Maximize2, QrCode } from 'lucide-react';
import { QrCodeSvg } from '../../components/QrCodeSvg';
import { buildDisplayModel } from '../../lib/display-view';
import { useCampaignState } from '../../lib/store';

const HexMapScene = lazy(() =>
  import('../hexcrawl/Scene3D/HexMapScene').then((m) => ({ default: m.HexMapScene }))
);

/** Tela da mesa: mapa, castelo ou cartão de cena, atmosfera e faixa de combate, sem edição. */
export const DisplayView: React.FC = () => {
  const { state, loading } = useCampaignState();
  const model = useMemo(() => buildDisplayModel(state), [state]);
  const [curtain, setCurtain] = useState<boolean>(model.display.curtain);
  const [showCurtainQr, setShowCurtainQr] = useState<boolean>(Boolean(model.display.showCurtainQr));
  const [overscan, setOverscan] = useState<boolean>(Boolean(model.display.overscan));

  // Sincroniza quando o Mestre aciona o controle remoto da TV
  useEffect(() => {
    setCurtain(model.display.curtain);
  }, [model.display.curtain]);
  useEffect(() => {
    setShowCurtainQr(Boolean(model.display.showCurtainQr));
  }, [model.display.showCurtainQr]);
  useEffect(() => {
    setOverscan(Boolean(model.display.overscan));
  }, [model.display.overscan]);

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

  const padClass = overscan ? 'p-[3%]' : '';

  if (curtain) {
    return (
      <main
        aria-label="Tela calma"
        className={`flex min-h-dvh flex-col items-center justify-center gap-6 bg-z-black px-6 text-center ${padClass}`}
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

  const activeWings = model.castle.nodes.filter((n) => n.status === 'active');
  const buildingWings = model.castle.nodes.filter((n) => n.status === 'building');
  const availableWings = model.castle.nodes.filter((n) => n.status === 'available');

  return (
    <main aria-label="Tela da mesa" className={`relative h-dvh w-full overflow-hidden bg-z-black ${padClass}`}>
      <div className="relative h-full w-full overflow-hidden">
        <header className="absolute inset-x-0 top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b-[3px] border-z-paper bg-z-black/90 px-4 py-2.5">
          <h1 className="font-anton text-[22px] uppercase leading-none tracking-[0.04em] text-z-paper">
            {model.title}
          </h1>
          <div className="flex items-center gap-2">
            <span className="z-tag--outline">{model.atmosphereLabel}</span>
            <button
              type="button"
              aria-pressed={overscan}
              onClick={() => setOverscan((v) => !v)}
              title="Aplicar margem segura (overscan) para TVs de sala"
              className={`z-btn ctl-md gap-1.5 ${overscan ? 'is-active' : ''}`}
            >
              <Maximize2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Margem</span>
            </button>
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
        ) : model.display.scene === 'card' ? (
          <section
            aria-label="Cartão de cena"
            className="flex h-full flex-col items-center justify-center gap-4 px-8 py-20 text-center"
          >
            <span className="z-tag text-[15px]">{model.atmosphereLabel}</span>
            <p className="max-w-4xl font-gothic text-[clamp(44px,8vw,96px)] leading-tight text-z-paper">
              {model.display.cardTitle?.trim() || model.title}
            </p>
            {model.display.cardSubtitle?.trim() ? (
              <p className="max-w-2xl font-typewriter text-[clamp(16px,2.2vw,24px)] leading-relaxed text-z-ink2">
                {model.display.cardSubtitle}
              </p>
            ) : null}
          </section>
        ) : model.display.scene === 'castle' ? (
          <section
            aria-label="Resumo público do Castelo"
            className="flex h-full flex-col justify-center gap-6 overflow-y-auto px-6 py-20 sm:px-12"
          >
            <div className="flex flex-wrap items-end justify-between gap-4 border-b-[3px] border-z-rule pb-4">
              <div className="flex items-center gap-3">
                <Castle className="h-8 w-8 shrink-0 text-z-app" aria-hidden="true" />
                <div>
                  <h2 className="z-title text-[38px] leading-none text-z-paper">castelo de valgris</h2>
                  <p className="mt-1 font-typewriter text-[15px] text-z-ink3">
                    Cofre: <span className="text-z-app tabular-nums">{model.castle.silver} pratas</span> · Suprimento:{' '}
                    <span className="text-z-paper">{model.castle.supplyDie}</span>
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <span className="z-tag">{activeWings.length} ativas</span>
                {buildingWings.length > 0 ? (
                  <span className="z-tag z-tag--outline">{buildingWings.length} em obra</span>
                ) : null}
                <span className="z-tag z-tag--paper">{availableWings.length} disponíveis</span>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[...activeWings, ...buildingWings, ...availableWings].slice(0, 12).map((node) => (
                <div
                  key={node.id}
                  className={`border-[3px] p-4 ${
                    node.status === 'active'
                      ? 'border-z-app bg-surface'
                      : node.status === 'building'
                        ? 'border-z-app bg-z-black'
                        : 'border-z-rule bg-z-black'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-anton text-[18px] uppercase text-z-paper">{node.title}</span>
                    <span className="font-anton text-[13px] uppercase text-z-app">
                      {node.status === 'active'
                        ? node.stalled
                          ? 'parada'
                          : 'ativa'
                        : node.status === 'building'
                          ? 'em obra'
                          : 'disponível'}
                    </span>
                  </div>
                  {node.subtitle ? (
                    <p className="mt-1 font-typewriter text-[13px] text-z-ink2">{node.subtitle}</p>
                  ) : null}
                </div>
              ))}
            </div>
          </section>
        ) : (
          <Suspense fallback={<p role="status" className="absolute inset-0 flex items-center justify-center font-typewriter text-[16px] text-z-ink3">Carregando mapa…</p>}>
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
      </div>
    </main>
  );
};
