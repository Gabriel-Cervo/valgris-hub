import React, { useEffect, useRef, useState } from 'react';
import {
  Castle,
  Compass,
  Eye,
  EyeOff,
  KeyRound,
  Layers,
  type LucideIcon,
  ScrollText,
  Search,
  ShieldAlert,
  Sun,
  X,
  UserRound,
} from 'lucide-react';
import { useWakeLock } from '../lib/useWakeLock';
import { preloadTab } from '../lib/module-loaders';
import { SyncStatusBadge } from './SyncStatusBadge';
import { useCampaign } from '../lib/store';
import type { AppTab } from '../types';
import { AccessGate } from './AccessGate';
import { WelcomeGate } from './WelcomeGate';
import { isWelcomePending } from '../lib/auth';
import { DmWhisperButton } from './DmWhisperDrawer';
import { UndoToastProvider } from './UndoToast';
import { WhisperOverlay } from './WhisperOverlay';

interface AppShellProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  onOpenCommandPalette?: () => void;
  children: React.ReactNode;
}

interface NavItem {
  id: AppTab;
  label: string;
  icon: LucideIcon;
  dmOnly?: boolean;
}

const NAV_ITEMS: readonly NavItem[] = [
  { id: 'sheets', label: 'Fichas', icon: ScrollText },
  { id: 'cards', label: 'Cartas', icon: Layers },
  { id: 'castle', label: 'Castelo', icon: Castle },
  { id: 'hexcrawl', label: 'Mapa 3D', icon: Compass },
  { id: 'dm', label: 'Escudo DM', icon: ShieldAlert, dmOnly: true },
] as const;

export const AppShell: React.FC<AppShellProps> = ({
  activeTab,
  onSelectTab,
  onOpenCommandPalette,
  children,
}) => {
  const {
    state,
    session,
    isDm,
    effectiveRole,
    saving,
    sync,
    notice,
    error,
    togglePreviewAsPlayer,
    dismissNotice,
    loading,
  } = useCampaign();

  const [accessOpen, setAccessOpen] = useState(false);
  // Ao abrir sem papel definido, pergunta "Mestre ou Jogador" antes de tudo
  const [welcomeOpen, setWelcomeOpen] = useState<boolean>(() => isWelcomePending());
  const [welcomeDismissible, setWelcomeDismissible] = useState<boolean>(false);

  // Ao trocar de aba, leva o foco (teclado e leitor de tela) ao conteúdo novo, sem rolar.
  // Na primeira renderização não mexe: o foco do carregamento fica onde o navegador pôs.
  const mainRef = useRef<HTMLElement>(null);
  const previousTab = useRef(activeTab);
  useEffect(() => {
    if (previousTab.current === activeTab) return;
    previousTab.current = activeTab;
    mainRef.current?.focus({ preventScroll: true });
  }, [activeTab]);
  // Celular não apaga enquanto a ficha ou o escudo estão na tela
  const wakeLock = useWakeLock(activeTab === 'sheets' || activeTab === 'dm');

  const visibleNavItems = NAV_ITEMS.filter((item) => !item.dmOnly || effectiveRole === 'dm');

  const boundSheet = session.playerSheetId
    ? state.sheets.find((s) => s.id === session.playerSheetId)
    : null;

  const roleLabel =
    effectiveRole === 'dm'
      ? 'Mestre'
      : session.previewAsPlayer
        ? 'Prévia Jogador'
        : boundSheet
          ? boundSheet.alias
            ? `${boundSheet.name} (${boundSheet.alias})`
            : boundSheet.name
          : 'Jogador';

  return (
    <div className="app-shell dossier-backdrop flex min-h-[100dvh] flex-col text-ink">
      {/* Skip-link acessível */}
      <a
        href="#main-content"
        className="no-print sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:rounded-[2px] focus:border focus:border-crimson-line focus:bg-void focus:px-3 focus:py-2 focus:text-[13px] focus:font-medium focus:text-ink"
      >
        Pular para o conteúdo
      </a>

      {/* Barra superior editorial seca e imóvel (sem backdrop-blur, sem pílulas) */}
      <header
        className="app-topbar no-print sticky top-0 z-40 border-b border-line-subtle bg-void/95 backdrop-blur-[6px]"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        <div className="mx-auto flex h-14 max-w-[1600px] items-center justify-between gap-2 px-3 sm:px-4 xl:gap-3">
          {/* Marca gravada */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            <svg
              width="22"
              height="22"
              viewBox="0 0 32 32"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <path
                d="M16 2.5L28 9.2V22.8L16 29.5L4 22.8V9.2L16 2.5Z"
                stroke="#B5262E"
                strokeWidth="1.6"
              />
              <path
                d="M11 11.2L16 22L21 11.2"
                stroke="#E9E4DA"
                strokeWidth="1.9"
                strokeLinecap="square"
                strokeLinejoin="miter"
              />
            </svg>
            <div className="flex items-baseline gap-2.5 leading-none">
              <span className="app-brand font-display text-[19px] font-semibold tracking-[-0.015em] text-ink">
                Valgris
              </span>
              <span className="hidden h-3.5 w-px self-center bg-line 2xl:inline-block" aria-hidden="true" />
              <span className="hidden text-[13px] text-ink-muted 2xl:inline">
                {state.meta.title}
              </span>
            </div>
          </div>

          {/* Navegação principal em linha única (0ms instantânea, fio inferior 2px carmesim) */}
          <nav
            aria-label="Módulos da campanha"
            className="app-nav hidden h-full items-stretch gap-0.5 md:flex xl:gap-1"
          >
            {visibleNavItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  onPointerEnter={() => preloadTab(item.id)}
                  onFocus={() => preloadTab(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`nav-tab-btn relative inline-flex items-center gap-1.5 px-2.5 text-[14px] xl:gap-2 xl:px-3 ${
                    active ? 'font-medium text-ink' : 'font-normal text-ink-muted'
                  }`}
                >
                  <Icon
                    aria-hidden={true}
                    className={`h-[15px] w-[15px] shrink-0 ${
                      active ? 'text-ink' : 'text-ink-faint'
                    }`}
                  />
                  <span className="nav-tab-stable" data-text={item.label}>
                    {item.label}
                  </span>
                  {active ? (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-2 bottom-0 h-[2px] bg-crimson"
                    />
                  ) : null}
                </button>
              );
            })}
          </nav>

          {/* Controles de papel e acesso */}
          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5 xl:gap-2">
            {effectiveRole === 'dm' && onOpenCommandPalette ? (
              <button
                type="button"
                onClick={onOpenCommandPalette}
                aria-label="Paleta de comandos ⌘K"
                title="Paleta de comandos do Mestre (Cmd+K / Ctrl+K)"
                className="btn-secondary ctl-md w-8 gap-1.5 px-0 text-ink-secondary sm:w-auto sm:px-2.5"
              >
                <Search className="h-3.5 w-3.5 shrink-0 text-brass" aria-hidden={true} />
                <kbd className="hidden font-ui text-[13px] font-semibold tracking-[0.04em] text-ink sm:inline">
                  ⌘K
                </kbd>
              </button>
            ) : null}

            {effectiveRole === 'dm' ? <DmWhisperButton className="px-2" /> : null}

            <SyncStatusBadge sync={sync} saving={saving} />

            {wakeLock.supported ? (
              <button
                type="button"
                onClick={wakeLock.toggle}
                aria-pressed={wakeLock.enabled}
                aria-label="Manter a tela acesa durante a sessão"
                title={
                  wakeLock.enabled
                    ? wakeLock.holding
                      ? 'Tela acesa enquanto a ficha ou o escudo estão abertos (clique para desligar)'
                      : 'Tela acesa ligada: vale na ficha e no escudo'
                    : 'Tela pode apagar sozinha (clique para manter acesa)'
                }
                className={`btn-ghost inline-flex h-8 w-8 items-center justify-center rounded-[2px] ${
                  wakeLock.enabled ? 'text-brass' : 'text-ink-muted'
                }`}
              >
                <Sun className="h-3.5 w-3.5 shrink-0" aria-hidden={true} />
              </button>
            ) : null}

            {/* Indicador seco de papel */}
            <div
              className="hidden min-w-0 items-center gap-1.5 text-[13px] text-ink-secondary xl:flex"
              title={
                session.mode === 'supabase'
                  ? 'Sincronizado via Supabase Realtime'
                  : 'Sincronizado localmente neste navegador'
              }
            >
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                  effectiveRole === 'dm'
                    ? 'bg-brass'
                    : session.previewAsPlayer
                      ? 'bg-crimson-text'
                      : 'bg-ink-muted'
                }`}
              />
              <span className="max-w-[110px] truncate font-medium">{roleLabel}</span>
            </div>

            <span className="hidden h-4 w-px bg-line xl:inline-block" aria-hidden="true" />

            {/* Prévia anti-spoiler para o Mestre */}
            {isDm ? (
              <button
                type="button"
                onClick={togglePreviewAsPlayer}
                aria-pressed={session.previewAsPlayer}
                aria-label={session.previewAsPlayer ? 'Voltar DM' : 'Ver Jogador'}
                title={
                  session.previewAsPlayer
                    ? 'Sair da prévia e voltar à visão de Mestre'
                    : 'Pré-visualizar a mesa como Jogador (sem spoilers)'
                }
                className={`inline-flex h-8 items-center gap-1.5 rounded-[2px] px-2 text-[13px] font-medium ${
                  session.previewAsPlayer
                    ? 'border border-brass-line bg-brass-wash text-brass'
                    : 'btn-ghost text-ink-secondary'
                }`}
              >
                {session.previewAsPlayer ? (
                  <>
                    <EyeOff className="h-3.5 w-3.5 shrink-0" aria-hidden={true} />
                    <span className="hidden 2xl:inline">Voltar DM</span>
                  </>
                ) : (
                  <>
                    <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden={true} />
                    <span className="hidden 2xl:inline">Ver Jogador</span>
                  </>
                )}
              </button>
            ) : null}

            {/* Trocar quem está jogando (reabre a tela de boas-vindas) */}
            <button
              type="button"
              onClick={() => {
                setWelcomeDismissible(true);
                setWelcomeOpen(true);
              }}
              aria-label={`${roleLabel}: trocar quem está jogando`}
              title="Trocar entre Mestre e Jogador"
              className="btn-secondary ctl-md gap-1.5 px-2.5 sm:px-3"
            >
              <UserRound className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden={true} />
              <span className="hidden max-w-[140px] truncate sm:inline">{roleLabel}</span>
            </button>

            {/* Links e PINs da mesa (só Mestre) */}
            {isDm ? (
              <button
                type="button"
                onClick={() => setAccessOpen(true)}
                aria-label="Links da mesa e PINs dos jogadores"
                title="Links da mesa e PINs dos jogadores"
                className="btn-ghost inline-flex h-8 w-8 items-center justify-center"
              >
                <KeyRound className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden={true} />
              </button>
            ) : null}
          </div>
        </div>

      </header>

      {/* Banner de aviso / erro */}
      {notice || error ? (
        <div
          role={error ? 'alert' : 'status'}
          aria-live="polite"
          className={`no-print border-b bg-void px-4 py-2 ${
            error ? 'border-crimson-line' : 'border-brass-line'
          }`}
        >
          <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-3 text-[13px]">
            <span className={error ? 'text-crimson-text' : 'text-brass'}>
              {error || notice}
            </span>
            <button
              type="button"
              onClick={dismissNotice}
              className="btn-ghost p-1 text-ink-muted"
              aria-label="Dispensar aviso"
            >
              <X className="h-4 w-4" aria-hidden={true} />
            </button>
          </div>
        </div>
      ) : null}

      {/* Área principal do módulo ativo */}
      <main ref={mainRef} id="main-content" tabIndex={-1} className="app-workspace flex-1 outline-none">
        <UndoToastProvider>{children}</UndoToastProvider>
      </main>

      {/* Celular: barra de abas embaixo, ao alcance do polegar (até 5 itens, ícone + rótulo, fio 2px carmesim no topo) */}
      <nav
        aria-label="Módulos da campanha (mobile)"
        className="app-bottom-nav no-print fixed inset-x-0 bottom-0 z-40 grid border-t border-line-subtle bg-void/95 backdrop-blur-[6px] md:hidden"
        style={{
          gridTemplateColumns: `repeat(${visibleNavItems.length}, minmax(0, 1fr))`,
          paddingBottom: 'env(safe-area-inset-bottom)',
        }}
      >
        {visibleNavItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              onTouchStart={() => preloadTab(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`relative flex h-14 min-w-0 flex-col items-center justify-center gap-1 px-1 text-[13px] leading-none ${
                active ? 'font-medium text-ink' : 'font-normal text-ink-muted'
              }`}
            >
              {active ? (
                <span aria-hidden="true" className="absolute inset-x-3 top-0 h-[2px] bg-crimson" />
              ) : null}
              <Icon
                aria-hidden={true}
                className={`h-[18px] w-[18px] shrink-0 ${active ? 'text-ink' : 'text-ink-muted'}`}
              />
              <span className="max-w-full truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <AccessGate open={accessOpen} onClose={() => setAccessOpen(false)} />
      <WelcomeGate
        open={welcomeOpen && !loading}
        dismissible={welcomeDismissible}
        onClose={() => setWelcomeOpen(false)}
        onEntered={(role) => {
          if (role === 'player') onSelectTab('sheets');
        }}
      />
      <WhisperOverlay />
    </div>
  );
};
