import React, { useEffect, useRef, useState } from 'react';
import {
  Castle,
  Compass,
  Eye,
  EyeOff,
  KeyRound,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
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
import { requestSheetSelection } from '../lib/hotkeys';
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

const SIDEBAR_KEY = 'valgris-hub:sidebar-collapsed:v2';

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
  const [moreOpen, setMoreOpen] = useState(false);
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      // Recolhido por padrão; só abre se a pessoa já tiver aberto antes neste aparelho
      return localStorage.getItem(SIDEBAR_KEY) !== '0';
    } catch {
      return false;
    }
  });
  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_KEY, next ? '1' : '0');
      } catch {
        // Ignora storage indisponível
      }
      return next;
    });
  };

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
  const mobileTabs = NAV_ITEMS.filter((item) => !item.dmOnly);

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

  const openSwitch = () => {
    setWelcomeDismissible(true);
    setWelcomeOpen(true);
  };

  const groupSheets = effectiveRole === 'dm' ? state.sheets : [];

  const brandMark = (size: number) => (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true" className="shrink-0">
      <path d="M16 2.5L28 9.2V22.8L16 29.5L4 22.8V9.2L16 2.5Z" stroke="#B5262E" strokeWidth="1.6" />
      <path
        d="M11 11.2L16 22L21 11.2"
        stroke="#E9E4DA"
        strokeWidth="1.9"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
    </svg>
  );

  return (
    <div className="app-shell dossier-backdrop flex min-h-[100dvh] text-ink">
      {/* Skip-link acessível */}
      <a
        href="#main-content"
        className="no-print sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:rounded-[2px] focus:border focus:border-crimson-line focus:bg-void focus:px-3 focus:py-2 focus:text-[13px] focus:font-medium focus:text-ink"
      >
        Pular para o conteúdo
      </a>

      {/* Desktop: menu lateral (aberto 248px / recolhido 72px) */}
      <aside
        aria-label="Menu do app"
        className={`app-sidebar no-print sticky top-0 hidden h-[100dvh] shrink-0 flex-col gap-6 overflow-y-auto overflow-x-hidden border-r border-line-subtle bg-void/95 px-3 py-4 md:flex ${
          collapsed ? 'w-[72px]' : 'w-[248px]'
        }`}
        data-collapsed={collapsed ? 'true' : undefined}
      >
        <div className={`flex h-10 shrink-0 items-center gap-3 ${collapsed ? 'justify-center' : 'px-1.5'}`}>
          {brandMark(28)}
          {!collapsed ? (
            <div className="flex min-w-0 flex-col leading-tight">
              <span className="app-brand font-display text-[19px] text-ink">Valgris</span>
              <span className="truncate font-ui text-[13px] font-medium text-ink-muted">
                {state.meta.title}
              </span>
            </div>
          ) : null}
        </div>

        <nav aria-label="Módulos da campanha" className="app-nav flex flex-col gap-1">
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
                aria-label={collapsed ? item.label : undefined}
                title={collapsed ? item.label : undefined}
                className={`side-nav-btn ${active ? 'is-active' : ''}`}
              >
                <span aria-hidden="true" className="side-nav-bar" />
                <Icon aria-hidden={true} className="h-[18px] w-[18px] shrink-0" />
                {!collapsed ? <span className="truncate">{item.label}</span> : null}
              </button>
            );
          })}
        </nav>

        {!collapsed && groupSheets.length > 0 ? (
          <section aria-label="Grupo" className="flex flex-col gap-1">
            <h2 className="side-label">Grupo</h2>
            {groupSheets.map((sheet) => (
              <button
                key={sheet.id}
                type="button"
                onClick={() => {
                  requestSheetSelection(sheet.id);
                  onSelectTab('sheets');
                }}
                className="side-tool h-11 justify-between"
                title={`Abrir a ficha de ${sheet.name}`}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  {sheet.avatarUrl ? (
                    <img
                      src={sheet.avatarUrl}
                      alt=""
                      className="img-outline h-7 w-7 shrink-0 rounded-full object-cover object-top"
                    />
                  ) : (
                    <span
                      aria-hidden="true"
                      className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#2a2b2d] font-display text-[12px] font-bold text-ink"
                    >
                      {sheet.name.slice(0, 2)}
                    </span>
                  )}
                  <span className="truncate font-display text-[14px] font-bold tracking-[0.04em] text-ink">
                    {sheet.alias || sheet.name.split(' ')[0]}
                  </span>
                </span>
                <span className="shrink-0 text-[13px] tabular-nums">
                  <span className="text-crimson-text">{sheet.pv.current}</span>
                  <span className="text-ink-faint"> · </span>
                  <span className="text-valgris-bright">{sheet.pd.current}</span>
                </span>
              </button>
            ))}
          </section>
        ) : null}

        <div className="mt-auto flex flex-col gap-1 border-t border-line-subtle pt-3">
          {effectiveRole === 'dm' && onOpenCommandPalette ? (
            <button
              type="button"
              onClick={onOpenCommandPalette}
              aria-label="Paleta de comandos ⌘K"
              title="Paleta de comandos do Mestre (Cmd+K / Ctrl+K)"
              className="side-tool"
            >
              <Search className="h-4 w-4 shrink-0 text-brass" aria-hidden={true} />
              {!collapsed ? (
                <>
                  <span>Comandos</span>
                  <kbd className="ml-auto font-ui text-[13px] text-ink-muted">⌘K</kbd>
                </>
              ) : null}
            </button>
          ) : null}

          {effectiveRole === 'dm' ? (
            <div className={collapsed ? 'flex justify-center' : 'px-1'}>
              <DmWhisperButton className={collapsed ? 'side-whisper-collapsed px-2' : 'w-full justify-start px-3'} />
            </div>
          ) : null}

          {wakeLock.supported ? (
            <button
              type="button"
              onClick={wakeLock.toggle}
              aria-pressed={wakeLock.enabled}
              aria-label={collapsed ? 'Tela acesa' : undefined}
              title={
                wakeLock.enabled
                  ? 'Tela acesa enquanto a ficha ou o escudo estão abertos (clique para desligar)'
                  : 'Tela pode apagar sozinha (clique para manter acesa)'
              }
              className={`side-tool ${wakeLock.enabled ? 'text-brass' : ''}`}
            >
              <Sun className="h-4 w-4 shrink-0" aria-hidden={true} />
              {!collapsed ? <span>Tela acesa</span> : null}
            </button>
          ) : null}

          {isDm ? (
            <button
              type="button"
              onClick={togglePreviewAsPlayer}
              aria-pressed={session.previewAsPlayer}
              aria-label={collapsed ? (session.previewAsPlayer ? 'Voltar DM' : 'Ver Jogador') : undefined}
              title={
                session.previewAsPlayer
                  ? 'Sair da prévia e voltar à visão de Mestre'
                  : 'Pré-visualizar a mesa como Jogador (sem spoilers)'
              }
              className={`side-tool ${session.previewAsPlayer ? 'text-brass' : ''}`}
            >
              {session.previewAsPlayer ? (
                <EyeOff className="h-4 w-4 shrink-0" aria-hidden={true} />
              ) : (
                <Eye className="h-4 w-4 shrink-0" aria-hidden={true} />
              )}
              {!collapsed ? (
                <span>{session.previewAsPlayer ? 'Voltar DM' : 'Ver Jogador'}</span>
              ) : null}
            </button>
          ) : null}

          {isDm ? (
            <button
              type="button"
              onClick={() => setAccessOpen(true)}
              aria-label={collapsed ? 'Links e PINs' : undefined}
              title="Links da mesa e PINs dos jogadores"
              className="side-tool"
            >
              <KeyRound className="h-4 w-4 shrink-0" aria-hidden={true} />
              {!collapsed ? <span>Links e PINs</span> : null}
            </button>
          ) : null}

          <div className={`flex h-10 items-center ${collapsed ? 'justify-center' : 'px-2'}`}>
            <SyncStatusBadge sync={sync} saving={saving} compact={collapsed} />
          </div>

          <button
            type="button"
            onClick={openSwitch}
            aria-label={collapsed ? `${roleLabel}: trocar quem está jogando` : undefined}
            title="Trocar entre Mestre e Jogador"
            className="side-tool h-12 border border-line-default"
          >
            <span
              aria-hidden="true"
              className={`grid h-6 w-6 shrink-0 place-items-center rounded-full font-display text-[12px] font-black text-void ${
                effectiveRole === 'dm' ? 'bg-brass' : 'bg-ink-secondary'
              }`}
            >
              {roleLabel.slice(0, 1)}
            </span>
            {!collapsed ? (
              <span className="flex min-w-0 flex-col text-left leading-tight">
                <span className="truncate text-ink">{roleLabel}</span>
                <span className="text-[13px] text-ink-muted">Trocar</span>
              </span>
            ) : null}
          </button>

          <button
            type="button"
            onClick={toggleCollapsed}
            aria-label={collapsed ? 'Expandir menu' : undefined}
            aria-expanded={!collapsed}
            title={collapsed ? 'Expandir menu' : 'Recolher menu'}
            className="side-tool"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4 shrink-0" aria-hidden={true} />
            ) : (
              <PanelLeftClose className="h-4 w-4 shrink-0" aria-hidden={true} />
            )}
            {!collapsed ? <span>Recolher</span> : null}
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
      {/* Celular: topo enxuto (marca + status) */}
      <header
        className="app-topbar no-print sticky top-0 z-40 border-b border-line-subtle bg-void/95 backdrop-blur-[6px] md:hidden"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        <div className="flex h-14 items-center justify-between gap-2 px-4">
          <div className="flex items-center gap-2">
            {brandMark(22)}
            <span className="app-brand font-display text-[16px] text-ink">Valgris</span>
          </div>
          <SyncStatusBadge sync={sync} saving={saving} />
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

      </div>

      {/* Celular: abas embaixo (módulos dos jogadores + "Mais" com o resto) */}
      <nav
        aria-label="Módulos da campanha (mobile)"
        className="app-bottom-nav no-print fixed inset-x-0 bottom-0 z-40 grid border-t border-line-subtle bg-void/95 backdrop-blur-[6px] md:hidden"
        style={{
          gridTemplateColumns: `repeat(${mobileTabs.length + 1}, minmax(0, 1fr))`,
          paddingBottom: 'env(safe-area-inset-bottom)',
        }}
      >
        {mobileTabs.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id && !moreOpen;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setMoreOpen(false);
                onSelectTab(item.id);
              }}
              onTouchStart={() => preloadTab(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`relative flex h-14 min-w-0 flex-col items-center justify-center gap-1 px-1 text-[13px] leading-none ${
                active ? 'font-medium text-ink' : 'font-normal text-ink-muted'
              }`}
            >
              {active ? <span aria-hidden="true" className="absolute inset-x-3 top-0 h-[2px] bg-crimson" /> : null}
              <Icon aria-hidden={true} className="h-[18px] w-[18px] shrink-0" />
              <span className="max-w-full truncate">{item.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMoreOpen((v) => !v)}
          aria-expanded={moreOpen}
          aria-haspopup="dialog"
          className={`relative flex h-14 min-w-0 flex-col items-center justify-center gap-1 px-1 text-[13px] leading-none ${
            moreOpen || (activeTab === 'dm' && !moreOpen) ? 'font-medium text-ink' : 'font-normal text-ink-muted'
          }`}
        >
          {moreOpen || activeTab === 'dm' ? (
            <span aria-hidden="true" className="absolute inset-x-3 top-0 h-[2px] bg-crimson" />
          ) : null}
          <Menu aria-hidden={true} className="h-[18px] w-[18px] shrink-0" />
          <span className="max-w-full truncate">Mais</span>
        </button>
      </nav>

      {moreOpen ? (
        <div className="no-print fixed inset-0 z-[39] md:hidden" onClick={() => setMoreOpen(false)}>
          <div aria-hidden="true" className="absolute inset-0 bg-[rgba(8,8,9,0.6)]" />
          <div
            role="dialog"
            aria-label="Mais opções"
            className="more-sheet absolute inset-x-0 flex flex-col gap-0.5 rounded-t-[8px] border-t border-line-strong bg-[#141516] px-2 pb-3 pt-4"
            style={{ bottom: 'var(--mobile-nav-h)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <span aria-hidden="true" className="mx-auto mb-3 h-1 w-9 rounded-full bg-[rgba(233,228,218,0.25)]" />
            {effectiveRole === 'dm' ? (
              <button
                type="button"
                className="more-row"
                aria-current={activeTab === 'dm' ? 'page' : undefined}
                onClick={() => {
                  setMoreOpen(false);
                  onSelectTab('dm');
                }}
              >
                <ShieldAlert className="h-5 w-5 shrink-0" aria-hidden={true} />
                Escudo DM
              </button>
            ) : null}
            {effectiveRole === 'dm' && onOpenCommandPalette ? (
              <button
                type="button"
                className="more-row"
                onClick={() => {
                  setMoreOpen(false);
                  onOpenCommandPalette();
                }}
              >
                <Search className="h-5 w-5 shrink-0 text-brass" aria-hidden={true} />
                Comandos
              </button>
            ) : null}
            {wakeLock.supported ? (
              <button type="button" className="more-row" aria-pressed={wakeLock.enabled} onClick={wakeLock.toggle}>
                <Sun className={`h-5 w-5 shrink-0 ${wakeLock.enabled ? 'text-brass' : ''}`} aria-hidden={true} />
                Manter tela acesa
              </button>
            ) : null}
            {isDm ? (
              <button
                type="button"
                className="more-row"
                aria-pressed={session.previewAsPlayer}
                onClick={() => {
                  setMoreOpen(false);
                  togglePreviewAsPlayer();
                }}
              >
                {session.previewAsPlayer ? (
                  <EyeOff className="h-5 w-5 shrink-0" aria-hidden={true} />
                ) : (
                  <Eye className="h-5 w-5 shrink-0" aria-hidden={true} />
                )}
                {session.previewAsPlayer ? 'Voltar DM' : 'Ver como jogador'}
              </button>
            ) : null}
            {isDm ? (
              <button
                type="button"
                className="more-row"
                onClick={() => {
                  setMoreOpen(false);
                  setAccessOpen(true);
                }}
              >
                <KeyRound className="h-5 w-5 shrink-0" aria-hidden={true} />
                Links e PINs
              </button>
            ) : null}
            <button
              type="button"
              className="more-row mt-2 rounded-none border-t border-line-subtle"
              onClick={() => {
                setMoreOpen(false);
                openSwitch();
              }}
            >
              <UserRound className="h-5 w-5 shrink-0" aria-hidden={true} />
              {roleLabel} · trocar
            </button>
          </div>
        </div>
      ) : null}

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
