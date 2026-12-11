import React, { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ShieldCheck, UserRound, X } from 'lucide-react';
import {
  DM_PASSWORD,
  clearRememberedChoice,
  getOrCreateLocalGmSecret,
  loadRememberedGmSecret,
  markWelcomeResolved,
  rememberGmSecret,
  saveRememberedChoice,
} from '../lib/auth';
import { useCampaign } from '../lib/store';

type Step = 'role' | 'player' | 'pin' | 'dm';

interface WelcomeGateProps {
  open: boolean;
  /** Na abertura do app o modal não fecha sem escolha; ao trocar depois, pode fechar. */
  dismissible: boolean;
  onClose: () => void;
  onEntered: (role: 'dm' | 'player') => void;
}

const STEP_TITLE: Record<Step, string> = {
  role: 'Quem está à mesa?',
  player: 'Escolha sua ficha',
  pin: 'PIN da ficha',
  dm: 'Acesso do Mestre',
};

export const WelcomeGate: React.FC<WelcomeGateProps> = ({ open, dismissible, onClose, onEntered }) => {
  const { state, session, switchToDm, switchToPlayer } = useCampaign();
  const titleId = useId();
  const [step, setStep] = useState<Step>('role');
  const [remember, setRemember] = useState(true);
  const [password, setPassword] = useState('');
  const [gmKey, setGmKey] = useState('');
  const [needsKey, setNeedsKey] = useState(false);
  const [pin, setPin] = useState('');
  const [pinSheetId, setPinSheetId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    setStep('role');
    setPassword('');
    setGmKey('');
    setPin('');
    setError(null);
  }, [open]);

  // Foco no primeiro controle de cada passo
  useEffect(() => {
    if (!open) return;
    const first = dialogRef.current?.querySelector<HTMLElement>('[data-autofocus]');
    first?.focus();
  }, [open, step]);

  useEffect(() => {
    if (!open || !dismissible) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, dismissible, onClose]);

  if (!open) return null;

  const finish = (role: 'dm' | 'player', sheetId: string | null) => {
    if (remember) saveRememberedChoice({ slug: session.slug, role, sheetId });
    else clearRememberedChoice();
    markWelcomeResolved();
    onEntered(role);
    onClose();
  };

  const go = (next: Step) => {
    setError(null);
    setStep(next);
  };

  const enterAsPlayer = async (sheetId: string, pinValue: string | null) => {
    setBusy(true);
    setError(null);
    const ok = await switchToPlayer(sheetId, pinValue);
    setBusy(false);
    if (ok) {
      finish('player', sheetId);
      return;
    }
    if (pinValue === null) {
      // Ficha protegida por PIN: pede antes de entrar
      setPinSheetId(sheetId);
      setPin('');
      setStep('pin');
    } else {
      setError('PIN incorreto para esta ficha.');
    }
  };

  const enterAsDm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.trim() !== DM_PASSWORD) {
      setError('Senha incorreta. Tente de novo.');
      return;
    }
    const secret =
      session.mode === 'local'
        ? getOrCreateLocalGmSecret(session.slug)
        : gmKey.trim() || loadRememberedGmSecret(session.slug);
    if (!secret) {
      setNeedsKey(true);
      setError(null);
      return;
    }
    setBusy(true);
    setError(null);
    const ok = await switchToDm(secret);
    setBusy(false);
    if (!ok) {
      setNeedsKey(true);
      setError('A chave do Mestre não confere com a campanha na nuvem.');
      return;
    }
    if (remember) rememberGmSecret(session.slug, secret);
    finish('dm', null);
  };

  const pinSheet = state.sheets.find((s) => s.id === pinSheetId);

  return createPortal(
    <div className="no-print fixed inset-0 z-[60] flex items-center justify-center bg-[rgba(8,8,9,0.6)] p-4 backdrop-blur-[3px]">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="welcome-gate relative flex max-h-[calc(100dvh-32px)] w-full max-w-[560px] flex-col gap-6 overflow-y-auto rounded-[4px] border border-line-strong bg-[rgba(18,19,20,0.94)] px-6 pb-8 pt-10 shadow-[0_30px_80px_rgba(0,0,0,0.6)] sm:px-8"
      >
        {dismissible ? (
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="btn-ghost absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center"
          >
            <X className="h-4 w-4" aria-hidden={true} />
          </button>
        ) : null}

        <div className="flex flex-col items-center gap-4 text-center">
          <svg aria-hidden="true" width="40" height="40" viewBox="0 0 40 40">
            <circle cx="20" cy="20" r="18" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <path d="M12 13 L20 29 L28 13" fill="none" stroke="currentColor" strokeWidth="2" />
          </svg>
          <p className="m-0 font-display text-[28px] font-black tracking-[0.08em] text-ink">Valgris</p>
          <h2 id={titleId} className="r3-ribbon">
            {STEP_TITLE[step]}
          </h2>
        </div>

        {step === 'role' ? (
          <div className="flex flex-wrap gap-4">
            <button type="button" data-autofocus className="welcome-choice" onClick={() => go('dm')}>
              <ShieldCheck className="h-9 w-9" strokeWidth={1.5} aria-hidden={true} />
              <span className="font-display text-[22px] font-bold">Mestre</span>
              <span className="welcome-hint">DM · pede a senha</span>
            </button>
            <button type="button" className="welcome-choice" onClick={() => go('player')}>
              <UserRound className="h-9 w-9" strokeWidth={1.5} aria-hidden={true} />
              <span className="font-display text-[22px] font-bold">Jogador</span>
              <span className="welcome-hint">Player · escolhe a ficha</span>
            </button>
          </div>
        ) : null}

        {step === 'player' ? (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3">
              {state.sheets.map((sheet, index) => (
                <button
                  key={sheet.id}
                  type="button"
                  data-autofocus={index === 0 ? true : undefined}
                  disabled={busy}
                  className="welcome-pc"
                  onClick={() => void enterAsPlayer(sheet.id, null)}
                >
                  {sheet.avatarUrl ? (
                    <img
                      src={sheet.avatarUrl}
                      alt=""
                      className="img-outline h-11 w-11 shrink-0 rounded-full object-cover object-top"
                    />
                  ) : (
                    <span
                      aria-hidden="true"
                      className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#2a2b2d] font-display text-[16px] font-bold"
                    >
                      {sheet.name.slice(0, 2)}
                    </span>
                  )}
                  <span className="flex min-w-0 flex-col gap-0.5 text-left">
                    <span className="font-display text-[18px] font-bold leading-tight text-ink">
                      {sheet.alias ? `${sheet.name} (${sheet.alias})` : sheet.name}
                    </span>
                    <span className="welcome-hint tabular-nums">
                      {[sheet.playerName, `Nível ${sheet.level}`].filter(Boolean).join(' · ')}
                    </span>
                  </span>
                </button>
              ))}
            </div>
            <div>
              <button type="button" className="welcome-back" onClick={() => go('role')}>
                <ChevronLeft className="h-4 w-4" aria-hidden={true} />
                Voltar
              </button>
            </div>
          </div>
        ) : null}

        {step === 'pin' && pinSheetId ? (
          <form
            className="flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              void enterAsPlayer(pinSheetId, pin);
            }}
          >
            <label htmlFor="welcome-pin" className="font-ui text-[13px] font-semibold text-ink-secondary">
              PIN da ficha de {pinSheet?.name ?? 'jogador'}
            </label>
            <input
              id="welcome-pin"
              data-autofocus
              type="password"
              inputMode="numeric"
              autoComplete="off"
              value={pin}
              onChange={(e) => {
                setPin(e.target.value);
                setError(null);
              }}
              className="dossier-input welcome-secret"
              aria-invalid={error ? true : undefined}
            />
            {error ? (
              <p role="alert" className="m-0 font-ui text-[13px] font-semibold text-crimson-text">
                {error}
              </p>
            ) : null}
            <div className="mt-1 flex items-center justify-between gap-3">
              <button type="button" className="welcome-back" onClick={() => go('player')}>
                <ChevronLeft className="h-4 w-4" aria-hidden={true} />
                Voltar
              </button>
              <button type="submit" disabled={busy} className="btn-primary ctl-lg">
                Entrar
              </button>
            </div>
          </form>
        ) : null}

        {step === 'dm' ? (
          <form className="flex flex-col gap-3" onSubmit={(e) => void enterAsDm(e)}>
            <label htmlFor="welcome-dm-password" className="font-ui text-[13px] font-semibold text-ink-secondary">
              Senha do Mestre
            </label>
            <input
              id="welcome-dm-password"
              data-autofocus
              type="password"
              inputMode="numeric"
              autoComplete="current-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError(null);
              }}
              placeholder="••••"
              className="dossier-input welcome-secret"
              aria-invalid={error ? true : undefined}
            />
            {needsKey ? (
              <>
                <label htmlFor="welcome-dm-key" className="mt-1 font-ui text-[13px] font-semibold text-ink-secondary">
                  Chave do Mestre (só na primeira vez neste aparelho)
                </label>
                <input
                  id="welcome-dm-key"
                  type="password"
                  autoComplete="off"
                  value={gmKey}
                  onChange={(e) => {
                    setGmKey(e.target.value);
                    setError(null);
                  }}
                  className="dossier-input h-10 px-3 text-[16px]"
                />
              </>
            ) : null}
            {error ? (
              <p role="alert" className="m-0 font-ui text-[13px] font-semibold text-crimson-text">
                {error}
              </p>
            ) : null}
            <div className="mt-1 flex items-center justify-between gap-3">
              <button type="button" className="welcome-back" onClick={() => go('role')}>
                <ChevronLeft className="h-4 w-4" aria-hidden={true} />
                Voltar
              </button>
              <button type="submit" disabled={busy} className="btn-primary ctl-lg">
                Entrar como Mestre
              </button>
            </div>
          </form>
        ) : null}

        <label className="flex cursor-pointer items-center justify-center gap-2 font-ui text-[13px] font-semibold text-ink-muted">
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
            className="h-4 w-4 accent-[#E9E4DA]"
          />
          Lembrar neste aparelho
        </label>
      </div>
    </div>,
    document.body
  );
};
