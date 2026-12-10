import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CloudUpload,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  RefreshCw,
  Shield,
  User,
  X,
} from 'lucide-react';
import { buildCampaignLinks, getOrCreateLocalGmSecret } from '../lib/auth';
import { useCampaign } from '../lib/store';
import { isSupabaseConfigured } from '../lib/supabase';

interface AccessGateProps {
  open: boolean;
  onClose: () => void;
}

export const AccessGate: React.FC<AccessGateProps> = ({ open, onClose }) => {
  const {
    rawState,
    state,
    session,
    isDm,
    switchToDm,
    switchToPlayer,
    setPlayerPin,
    publishToSupabase,
    resetFromVaultSnapshot,
  } = useCampaign();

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
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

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
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-[4px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="access-gate-title"
      onClick={onClose}
    >
      <div
        className="dossier-frame dossier-modal-surface animate-dossier-in max-h-[88dvh] w-full max-w-2xl overflow-y-auto p-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabeçalho do modal */}
        <div className="flex items-start justify-between gap-4 pb-4">
          <div className="min-w-0">
            <h2
              id="access-gate-title"
              className="font-display text-[24px] font-semibold leading-[1.1] text-ink"
            >
              Acesso à mesa e chaves
            </h2>
            <p className="mt-1 text-[13px] text-ink-muted">
              Campanha <span className="text-ink-secondary">{state.meta.title}</span> ·{' '}
              {session.mode === 'supabase' ? 'Supabase Realtime' : 'Modo Local neste navegador'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-ghost p-2 text-ink-muted"
            aria-label="Fechar janela de acesso"
          >
            <X className="h-4 w-4" aria-hidden={true} />
          </button>
        </div>

        <div className="dossier-rule mb-5" />

        {feedback ? (
          <div
            role={feedbackKind === 'error' ? 'alert' : 'status'}
            aria-live="polite"
            className={`mb-5 border-l-2 px-3.5 py-2.5 text-[13px] ${
              feedbackKind === 'error'
                ? 'border-crimson bg-crimson-wash text-crimson-text'
                : 'border-brass bg-brass-wash text-brass'
            }`}
          >
            {feedback}
          </div>
        ) : null}

        {/* Seção 1: Formulários Jogador e Mestre separados por 1 fio vertical (zero caixas aninhadas) */}
        <div className="grid gap-6 md:grid-cols-2 md:gap-0 md:divide-x md:divide-line-subtle">
          <form onSubmit={handleEnterAsPlayer} className="md:pr-6">
            <div className="mb-3.5 flex items-center gap-2 text-[14px] font-medium text-ink">
              <User className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden={true} />
              <span>Entrar como Jogador</span>
            </div>

            <div className="space-y-3">
              <div>
                <label
                  htmlFor="access-sheet-select"
                  className="block text-[13px] text-ink-muted"
                >
                  Personagem
                </label>
                <select
                  id="access-sheet-select"
                  name="sheetId"
                  value={selectedSheetId}
                  onChange={(e) => setSelectedSheetId(e.target.value)}
                  className="dossier-input mt-1.5 w-full px-3 py-2 text-[14px]"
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
                  className="block text-[13px] text-ink-muted"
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
                  className="dossier-input mt-1.5 w-full px-3 py-2 text-[14px] tabular-nums"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="btn-secondary mt-4 min-h-[40px] w-full px-3 py-2 text-[13px] font-medium"
            >
              Assumir papel de Jogador
            </button>
          </form>

          <form
            onSubmit={handleEnterAsDm}
            className="border-t border-line-subtle pt-5 md:border-t-0 md:pl-6 md:pt-0"
          >
            <div className="mb-3.5 flex items-center gap-2 text-[14px] font-medium text-ink">
              <Shield className="h-4 w-4 shrink-0 text-brass" aria-hidden={true} />
              <span>Acesso do Mestre</span>
            </div>

            <div>
              <label
                htmlFor="access-gm-secret"
                className="block text-[13px] text-ink-muted"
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
                className="dossier-input mt-1.5 w-full px-3 py-2 text-[14px]"
              />
            </div>

            <button
              type="submit"
              disabled={busy || !gmSecretInput.trim()}
              className="btn-primary mt-4 min-h-[40px] w-full px-3 py-2 text-[13px] font-medium"
            >
              Desbloquear escudo
            </button>

            {session.mode === 'local' && !isDm ? (
              <button
                type="button"
                onClick={handleQuickLocalDm}
                disabled={busy}
                className="btn-ghost mt-2 w-full px-3 py-1.5 text-[13px] text-brass"
              >
                Troca rápida local: voltar para Mestre
              </button>
            ) : null}
          </form>
        </div>

        {/* Seção 2: Links e PINs (exclusivo do Mestre) */}
        {isDm ? (
          <div className="mt-6">
            <div className="dossier-rule mb-5" />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 shrink-0 text-brass" aria-hidden={true} />
                <h3 className="text-[15px] font-medium text-ink">
                  Links da mesa e PINs dos jogadores
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void resetFromVaultSnapshot()}
                  className="btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-[13px]"
                >
                  <RefreshCw className="h-3.5 w-3.5 shrink-0" aria-hidden={true} />
                  <span>Sincronizar snapshot</span>
                </button>
                {isSupabaseConfigured && session.mode === 'local' ? (
                  <button
                    type="button"
                    onClick={() => void handlePublish()}
                    disabled={busy}
                    className="btn-secondary inline-flex items-center gap-1.5 border-brass-line px-3 py-1.5 text-[13px] text-brass"
                  >
                    <CloudUpload className="h-3.5 w-3.5 shrink-0" aria-hidden={true} />
                    <span>Publicar no Supabase</span>
                  </button>
                ) : null}
              </div>
            </div>

            {/* Link Privado do Mestre */}
            <div className="mt-4 border-y border-line-subtle py-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
                <span className="font-medium text-ink">Link privado do Mestre</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowGmUrl((v) => !v)}
                    className="btn-ghost inline-flex items-center gap-1.5 px-2.5 py-1 text-[13px]"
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
                    className="btn-secondary inline-flex items-center gap-1.5 px-2.5 py-1 text-[13px]"
                  >
                    {copiedKey === 'gm' ? (
                      <Check className="h-3.5 w-3.5 shrink-0 text-[#4E9F6E]" aria-hidden={true} />
                    ) : (
                      <Copy className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden={true} />
                    )}
                    <span className="btn-swap-label">
                      <span className={copiedKey === 'gm' ? '' : 'invisible'}>Copiado</span>
                      <span className={copiedKey === 'gm' ? 'invisible' : ''}>Copiar link</span>
                    </span>
                  </button>
                </div>
              </div>
              <p className="mt-1.5 truncate font-mono text-[13px] text-ink-muted">
                {showGmUrl ? links.gmUrl : '••••••••••••••••••••••••••••••••••••••••'}
              </p>
            </div>

            {/* Lista editorial de PINs e Links por Jogador */}
            <div className="divide-y divide-line-subtle">
              {links.playerLinks.map((pl) => {
                const isCopied = copiedKey === pl.sheetId;
                return (
                  <div
                    key={pl.sheetId}
                    className="flex flex-wrap items-center justify-between gap-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="text-[14px] font-medium text-ink">{pl.name}</div>
                      {pl.playerName ? (
                        <div className="text-[13px] text-ink-muted">
                          Jogador: {pl.playerName}
                        </div>
                      ) : null}
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="relative">
                        <Lock
                          className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-faint"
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
                          className="dossier-input w-28 py-1.5 pl-7 pr-2 text-[13px] tabular-nums"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => void copyText(pl.sheetId, pl.url)}
                        className="btn-secondary inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[13px]"
                      >
                        {isCopied ? (
                          <Check className="h-3.5 w-3.5 shrink-0 text-[#4E9F6E]" aria-hidden={true} />
                        ) : (
                          <Copy className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden={true} />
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
  );
};
