import React, { useMemo, useState } from 'react';
import { useEscapeKey } from '../lib/useEscapeKey';
import {
  Check,
  CloudUpload,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  QrCode,
  RefreshCw,
  Shield,
  User,
  X,
} from 'lucide-react';
import { buildCampaignLinks, getOrCreateLocalGmSecret } from '../lib/auth';
import { QrCodeSvg } from './QrCodeSvg';
import { useCampaignState, useCampaignActions } from '../lib/store';
import { isSupabaseConfigured } from '../lib/supabase';

interface AccessGateProps {
  open: boolean;
  onClose: () => void;
}

export const AccessGate: React.FC<AccessGateProps> = ({ open, onClose }) => {
  const { rawState, state, session, isDm } = useCampaignState();
  const { switchToDm, switchToPlayer, setPlayerPin, publishToSupabase, resetFromVaultSnapshot } = useCampaignActions();

  const [selectedSheetId, setSelectedSheetId] = useState<string>(
    session.playerSheetId ?? state.sheets[0]?.id ?? ''
  );
  const [pinInput, setPinInput] = useState<string>(session.playerPin ?? '');
  const [gmSecretInput, setGmSecretInput] = useState<string>('');
  const [showGmUrl, setShowGmUrl] = useState<boolean>(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [busy, setBusy] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [feedbackKind, setFeedbackKind] = useState<'info' | 'error'>('info');
  const [qrTarget, setQrTarget] = useState<{ title: string; subtitle?: string; url: string } | null>(null);

  const playerPins = useMemo(() => rawState.dm?.playerPins ?? {}, [rawState.dm?.playerPins]);

  const links = useMemo(
    () =>
      buildCampaignLinks(
        session.slug,
        session.gmSecret,
        rawState.sheets,
        playerPins,
        session.mode
      ),
    [session.slug, session.gmSecret, rawState.sheets, playerPins, session.mode]
  );

  // Fechamento imediato por Escape (sem animação em tecla)
  useEscapeKey(onClose, open);

  if (!open) return null;

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      setFeedbackKind('error');
      setFeedback('Não foi possível copiar automaticamente.');
    }
  };

  const handleEnterAsPlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    const ok = await switchToPlayer(selectedSheetId || null, pinInput || null);
    setBusy(false);
    if (ok) {
      onClose();
    } else {
      setFeedbackKind('error');
      setFeedback('PIN incorreto para esta ficha.');
    }
  };

  const handleEnterAsDm = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    const ok = await switchToDm(gmSecretInput);
    setBusy(false);
    if (ok) {
      setGmSecretInput('');
      onClose();
    } else {
      setFeedbackKind('error');
      setFeedback('Chave secreta de Mestre inválida.');
    }
  };

  const handleQuickLocalDm = async () => {
    const localSecret = getOrCreateLocalGmSecret(session.slug);
    setBusy(true);
    const ok = await switchToDm(localSecret);
    setBusy(false);
    if (ok) onClose();
  };

  const handlePublish = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      await publishToSupabase(session.slug);
      setFeedbackKind('info');
      setFeedback('Campanha publicada no Supabase.');
    } catch (err) {
      setFeedbackKind('error');
      setFeedback(err instanceof Error ? err.message : 'Falha ao publicar no Supabase.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="access-gate-title"
      onClick={onClose}
    >
      <div
        className="z-panel z-panel--shadow max-h-[88dvh] w-full max-w-2xl overflow-y-auto p-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabeçalho do modal */}
        <div className="flex items-start justify-between gap-4 border-b-[3px] border-z-rule pb-4">
          <div className="min-w-0">
            <h2
              id="access-gate-title"
              className="z-title text-[30px] leading-none"
            >
              acesso à mesa e chaves
            </h2>
            <p className="mt-1.5 text-[13px] text-z-ink3">
              Campanha <span className="text-z-ink2">{state.meta.title}</span> ·{' '}
              {session.mode === 'supabase' ? 'Supabase Realtime' : 'Modo Local neste navegador'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="z-btn-ghost flex h-9 w-9 shrink-0 items-center justify-center p-0"
            aria-label="Fechar janela de acesso"
          >
            <X className="h-4 w-4" aria-hidden={true} />
          </button>
        </div>

        <div className="mt-5">
          {feedback ? (
            <div
              role={feedbackKind === 'error' ? 'alert' : 'status'}
              aria-live="polite"
              className={`mb-5 border-l-[4px] bg-z-black px-3.5 py-2.5 text-[13px] ${
                feedbackKind === 'error'
                  ? 'border-z-app2 text-z-app2'
                  : 'border-z-app text-z-app'
              }`}
            >
              {feedback}
            </div>
          ) : null}

          {/* Seção 1: Formulários Jogador e Mestre */}
          <div className="grid gap-6 md:grid-cols-2 md:gap-0 md:divide-x-[3px] md:divide-z-rule">
            <form onSubmit={handleEnterAsPlayer} className="md:pr-6">
              <div className="mb-3.5 flex items-center gap-2 font-anton text-[18px] text-z-paper">
                <User className="h-4 w-4 shrink-0 text-z-app" aria-hidden={true} />
                <span>Entrar como Jogador</span>
              </div>

              <div className="space-y-3">
                <div>
                  <label
                    htmlFor="access-sheet-select"
                    className="block text-[13px] text-z-ink3"
                  >
                    Personagem
                  </label>
                  <select
                    id="access-sheet-select"
                    name="sheetId"
                    value={selectedSheetId}
                    onChange={(e) => setSelectedSheetId(e.target.value)}
                    className="z-input mt-1.5 w-full px-3 py-2 text-[14px]"
                  >
                    <option value="">Observador (somente leitura)</option>
                    {state.sheets.map((sheet) => (
                      <option key={sheet.id} value={sheet.id}>
                        {sheet.alias ? `${sheet.name} (${sheet.alias})` : sheet.name}
                        {sheet.playerName ? ` — ${sheet.playerName}` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="access-player-pin"
                    className="block text-[13px] text-z-ink3"
                  >
                    PIN da ficha
                  </label>
                  <input
                    id="access-player-pin"
                    name="playerPin"
                    type="password"
                    inputMode="numeric"
                    spellCheck={false}
                    autoComplete="off"
                    value={pinInput}
                    onChange={(e) => setPinInput(e.target.value)}
                    placeholder="Deixe vazio se sem PIN…"
                    className="z-input mt-1.5 w-full px-3 py-2 text-[14px] tabular-nums"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="z-btn ctl-lg mt-4 min-h-[40px] w-full"
              >
                Assumir papel de Jogador
              </button>
            </form>

            <form
              onSubmit={handleEnterAsDm}
              className="border-t-[3px] border-z-rule pt-5 md:border-t-0 md:pl-6 md:pt-0"
            >
              <div className="mb-3.5 flex items-center gap-2 font-anton text-[18px] text-z-app">
                <Shield className="h-4 w-4 shrink-0 text-z-app" aria-hidden={true} />
                <span>Acesso do Mestre</span>
              </div>

              <div>
                <label
                  htmlFor="access-gm-secret"
                  className="block text-[13px] text-z-ink3"
                >
                  Chave secreta do DM
                </label>
                <input
                  id="access-gm-secret"
                  name="gmSecret"
                  type="password"
                  spellCheck={false}
                  autoComplete="off"
                  value={gmSecretInput}
                  onChange={(e) => setGmSecretInput(e.target.value)}
                  placeholder="Cole a chave secreta…"
                  className="z-input mt-1.5 w-full px-3 py-2 text-[14px]"
                />
              </div>

              <button
                type="submit"
                disabled={busy || !gmSecretInput.trim()}
                className="z-btn-primary ctl-lg mt-4 min-h-[40px] w-full"
              >
                Desbloquear escudo
              </button>

              {session.mode === 'local' && !isDm ? (
                <button
                  type="button"
                  onClick={handleQuickLocalDm}
                  disabled={busy}
                  className="z-btn-ghost ctl-md mt-2 w-full text-z-app"
                >
                  Troca rápida local: voltar para Mestre
                </button>
              ) : null}
            </form>
          </div>

          {/* Seção 2: Links e PINs (exclusivo do Mestre) */}
          {isDm ? (
            <div className="mt-6 border-t-[3px] border-z-rule pt-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <KeyRound className="h-4 w-4 shrink-0 text-z-app" aria-hidden={true} />
                  <h3 className="font-anton text-[18px] text-z-paper">
                    Links da mesa e PINs dos jogadores
                  </h3>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setQrTarget((prev) =>
                        prev?.url === links.generalPlayerUrl
                          ? null
                          : {
                              title: 'Mesa (Jogadores)',
                              subtitle: 'Aponte a câmera do celular para entrar na campanha',
                              url: links.generalPlayerUrl,
                            }
                      )
                    }
                    className={`z-btn ctl-md gap-1.5 ${qrTarget?.url === links.generalPlayerUrl ? 'is-active' : ''}`}
                  >
                    <QrCode className="h-3.5 w-3.5 shrink-0" aria-hidden={true} />
                    <span>QR da mesa</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void resetFromVaultSnapshot()}
                    className="z-btn ctl-md gap-1.5"
                  >
                    <RefreshCw className="h-3.5 w-3.5 shrink-0" aria-hidden={true} />
                    <span>Sincronizar snapshot</span>
                  </button>
                  {isSupabaseConfigured && session.mode === 'local' ? (
                    <button
                      type="button"
                      onClick={() => void handlePublish()}
                      disabled={busy}
                      className="z-btn ctl-md gap-1.5 border-z-app text-z-app"
                    >
                      <CloudUpload className="h-3.5 w-3.5 shrink-0" aria-hidden={true} />
                      <span>Publicar no Supabase</span>
                    </button>
                  ) : null}
                </div>
              </div>

              {/* Link Privado do Mestre */}
              <div className="mt-4 border-y-[2px] border-z-rule py-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
                  <span className="font-anton text-[15px] text-z-paper">Link privado do Mestre</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setShowGmUrl((v) => !v)}
                      className="z-btn-ghost ctl-sm gap-1.5"
                    >
                      {showGmUrl ? (
                        <EyeOff className="h-3.5 w-3.5 shrink-0" aria-hidden={true} />
                      ) : (
                        <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden={true} />
                      )}
                      <span className="btn-swap-label">
                        <span className={showGmUrl ? '' : 'invisible'}>Ocultar</span>
                        <span className={showGmUrl ? 'invisible' : ''}>Revelar</span>
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void copyText('gm', links.gmUrl)}
                      className="z-btn ctl-sm gap-1.5"
                    >
                      {copiedKey === 'gm' ? (
                        <Check className="h-3.5 w-3.5 shrink-0 text-z-app" aria-hidden={true} />
                      ) : (
                        <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden={true} />
                      )}
                      <span className="btn-swap-label">
                        <span className={copiedKey === 'gm' ? '' : 'invisible'}>Copiado</span>
                        <span className={copiedKey === 'gm' ? 'invisible' : ''}>Copiar link</span>
                      </span>
                    </button>
                  </div>
                </div>
                <p className="mt-1.5 truncate text-[13px] text-z-ink3">
                  {showGmUrl ? links.gmUrl : '••••••••••••••••••••••••••••••••••••••••'}
                </p>
              </div>

              {qrTarget ? (
                <div className="mt-4 flex flex-col items-center gap-3 border-[3px] border-z-app bg-z-black p-4 text-center sm:flex-row sm:text-left">
                  <QrCodeSvg
                    value={qrTarget.url}
                    size={168}
                    label={`QR Code para ${qrTarget.title}`}
                    className="shrink-0 border-[3px] border-z-paper"
                  />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-anton text-[18px] uppercase text-z-app">{qrTarget.title}</p>
                        {qrTarget.subtitle ? (
                          <p className="font-typewriter text-[13px] text-z-ink2">{qrTarget.subtitle}</p>
                        ) : null}
                      </div>
                      <button
                        type="button"
                        onClick={() => setQrTarget(null)}
                        aria-label="Fechar QR Code"
                        className="z-btn-ghost flex h-8 w-8 shrink-0 items-center justify-center p-0"
                      >
                        <X className="h-4 w-4" aria-hidden={true} />
                      </button>
                    </div>
                    <p className="break-all font-typewriter text-[13px] text-z-ink3">{qrTarget.url}</p>
                  </div>
                </div>
              ) : null}

              {/* Lista de PINs e Links por Jogador */}
              <div className="divide-y-[2px] divide-z-rule">
                {links.playerLinks.map((pl) => {
                  const isCopied = copiedKey === pl.sheetId;
                  return (
                    <div
                      key={pl.sheetId}
                      className="flex flex-wrap items-center justify-between gap-3 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="font-anton text-[16px] text-z-paper">{pl.name}</div>
                        {pl.playerName ? (
                          <div className="text-[13px] text-z-ink3">
                            Jogador: {pl.playerName}
                          </div>
                        ) : null}
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="relative">
                          <Lock
                            className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-z-ink3"
                            aria-hidden={true}
                          />
                          <input
                            type="text"
                            inputMode="numeric"
                            spellCheck={false}
                            value={playerPins[pl.sheetId] ?? ''}
                            onChange={(e) => void setPlayerPin(pl.sheetId, e.target.value)}
                            placeholder="PIN…"
                            aria-label={`PIN de ${pl.name}`}
                            className="z-input w-28 py-1.5 pl-7 pr-2 text-[13px] tabular-nums"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setQrTarget((prev) =>
                              prev?.url === pl.url
                                ? null
                                : {
                                    title: pl.name,
                                    subtitle: pl.hasPin
                                      ? 'Abre direto a ficha já com o PIN aplicado'
                                      : 'Abre direto a ficha deste personagem',
                                    url: pl.url,
                                  }
                            )
                          }
                          aria-pressed={qrTarget?.url === pl.url}
                          aria-label={`Mostrar QR Code de ${pl.name}`}
                          title="Mostrar QR Code para escanear no celular"
                          className={`z-btn ctl-md gap-1.5 ${qrTarget?.url === pl.url ? 'is-active' : ''}`}
                        >
                          <QrCode className="h-3.5 w-3.5 shrink-0" aria-hidden={true} />
                          <span>QR</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void copyText(pl.sheetId, pl.url)}
                          className="z-btn ctl-md gap-1.5"
                        >
                          {isCopied ? (
                            <Check className="h-3.5 w-3.5 shrink-0 text-z-app" aria-hidden={true} />
                          ) : (
                            <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden={true} />
                          )}
                          <span className="btn-swap-label">
                            <span className={isCopied ? '' : 'invisible'}>Copiado</span>
                            <span className={isCopied ? 'invisible' : ''}>Copiar link</span>
                          </span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};
