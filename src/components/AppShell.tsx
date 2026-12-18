import React, { useEffect, useRef, useState } from 'react';
import { readJson, readString, writeJson, writeString } from '../lib/storage';
import {
  Sun,
  Moon,
  Star,
  ALargeSmall,
  BookOpen,
  Castle,
  ChevronDown,
  Compass,
  DoorOpen,
  Eye,
  EyeOff,
  KeyRound,
  Link2,
  Menu,
  Monitor,
  PanelLeftClose,
  PanelLeftOpen,
  Layers,
  type LucideIcon,
  ScrollText,
  Search,
  ShieldAlert,
  Smartphone,
  Sparkles,
  X,
  UserRound,
} from 'lucide-react';
import { toggleTheme } from '../lib/theme';
import { useWakeLock } from '../lib/wake-lock';
import { preloadTab } from '../lib/module-loaders';
import {
  DM_SUBTAB_CHANGED_EVENT,
  SELECT_SHEET_EVENT,
  dmSubTabFromUrl,
  requestDmSubTab,
  requestSheetSelection,
  sheetFromUrl,
} from '../lib/hotkeys';
import { PartyVitalsBar } from '../features/sheets/PartyVitalsBar';
import { resolveInitialSheetId } from '../features/sheets/sheet-utils';
import { SyncStatusBadge, describeSync } from './SyncStatusBadge';
import { useCampaign } from '../lib/store';
import type { AppTab } from '../types';
import { AccessGate } from './AccessGate';
import { WelcomeGate } from './WelcomeGate';
import { isWelcomePending } from '../lib/auth';
import { LegibilityDialog } from './LegibilityDialog';
import { DmWhisperButton } from './DmWhisperDrawer';
import { TvControlModal } from './TvControlModal';
import { UndoToastProvider } from './UndoToast';
import { WhisperOverlay } from './WhisperOverlay';
import { SessionFeedbackPrompt } from './SessionFeedbackPrompt';
import { requestImprov } from '../lib/improv-nav';

interface AppShellProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  onOpenCommandPalette?: () => void;
  onOpenQuickRules?: () => void;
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
  // Jogadores veem só as cartas da própria ficha (no Alforge), sem o baralho inteiro
  { id: 'cards', label: 'Cartas', icon: Layers, dmOnly: true },
  { id: 'castle', label: 'Castelo', icon: Castle },
  { id: 'hexcrawl', label: 'Mapa', icon: Compass },
  { id: 'dm', label: 'Ferramentas', icon: ShieldAlert, dmOnly: true },
] as const;

const SIDEBAR_KEY = 'valgris-hub:sidebar-collapsed:v2';

/** Itens do menu lateral que têm subitens e podem ser mostrados/escondidos. */
type SideGroup = 'sheets' | 'access';
const SIDE_GROUPS_KEY = 'valgris-hub:sidebar-groups-closed:v1';
const DESKTOP_ITEMS = [
  ...NAV_ITEMS,
  { id: 'improv', label: 'Improviso', icon: Sparkles, dmOnly: true },
] as const;
const pinsKey = (role: string) => `valgris-hub:pins:v1:${role}`;

function loadPins(role: string) {
  const saved = readJson<unknown>(pinsKey(role), null);
  return Array.isArray(saved)
    ? saved.filter((id): id is string => typeof id === 'string')
    : role === 'dm' ? ['hexcrawl', 'improv'] : ['hexcrawl'];
}

function readClosedGroups(): SideGroup[] {
  const raw = readJson<unknown>(SIDE_GROUPS_KEY, []);
  return Array.isArray(raw)
    ? raw.filter((g): g is SideGroup => g === 'sheets' || g === 'access')
    : [];
}

export const AppShell: React.FC<AppShellProps> = ({
  activeTab,
  onSelectTab,
  onOpenCommandPalette,
  onOpenQuickRules,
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
  const [tvOpen, setTvOpen] = useState(false);
  // Ao abrir sem papel definido, pergunta "Mestre ou Jogador" antes de tudo
  const [welcomeOpen, setWelcomeOpen] = useState<boolean>(() => isWelcomePending());
  const [welcomeDismissible, setWelcomeDismissible] = useState<boolean>(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [legibilityOpen, setLegibilityOpen] = useState(false);
  const wakeLock = useWakeLock();
  const [collapsed, setCollapsed] = useState(() => readString(SIDEBAR_KEY) === '1');
  const [dark, setDark] = useState(
    () => typeof document !== 'undefined' && document.documentElement.dataset.theme === 'dark'
  );
  const themeButton = () => {
    const Icon = dark ? Sun : Moon;
    const label = dark ? 'Usar tema claro' : 'Usar tema escuro';
    return (
      <button type="button" aria-label={label} title={label} className="side-group-toggle h-10 self-center"
        onClick={() => setDark(toggleTheme())}>
        <Icon aria-hidden="true" className="h-5 w-5" />
      </button>
    );
  };
  const [preferences, setPreferences] = useState(() => ({
    dm: loadPins('dm'),
    player: loadPins('player'),
  }));
  const pins = preferences[effectiveRole];
  const togglePin = (id: string) => {
    const next = pins.includes(id) ? pins.filter((key) => key !== id) : [...pins, id];
    setPreferences({ ...preferences, [effectiveRole]: next });
    writeJson(pinsKey(effectiveRole), next);
  };
  const [closedGroups, setClosedGroups] = useState<SideGroup[]>(readClosedGroups);
  const isGroupOpen = (group: SideGroup) => !closedGroups.includes(group);
  const toggleGroup = (group: SideGroup) => {
    setClosedGroups((prev) => {
      const next = prev.includes(group) ? prev.filter((g) => g !== group) : [...prev, group];
      writeJson(SIDE_GROUPS_KEY, next);
      return next;
    });
  };
  const syncProblem = describeSync(sync, saving)?.urgent ?? false;

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      writeString(SIDEBAR_KEY, next ? '1' : '0');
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
  // Sub-aba aberta nas Ferramentas: o Improviso tem item próprio no menu lateral
  const [dmSubTab, setDmSubTab] = useState<string | null>(() =>
    typeof window !== 'undefined' ? dmSubTabFromUrl() : null
  );
  useEffect(() => {
    const onChanged = (e: Event) => setDmSubTab((e as CustomEvent<string>).detail);
    window.addEventListener(DM_SUBTAB_CHANGED_EVENT, onChanged);
    return () => window.removeEventListener(DM_SUBTAB_CHANGED_EVENT, onChanged);
  }, []);
  const improvOpen = activeTab === 'dm' && dmSubTab === 'improv';
  const openImprov = () => {
    requestDmSubTab('improv');
    setDmSubTab('improv');
    onSelectTab('dm');
  };

  const visible = DESKTOP_ITEMS.filter((item) => !item.dmOnly || effectiveRole === 'dm');
  const pinned = visible.filter(item => pins.includes(item.id))
    .sort((a, b) => pins.indexOf(a.id) - pins.indexOf(b.id));
  const visibleNavItems = [...pinned, ...visible.filter(item => !pins.includes(item.id))];
  // As Ferramentas ficam no menu "Mais" do celular; as Cartas só aparecem para o Mestre
  const mobileTabs = NAV_ITEMS.filter(
    (item) => item.id !== 'dm' && (!item.dmOnly || effectiveRole === 'dm')
  );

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

  const [activeSheetId, setActiveSheetId] = useState<string | null>(() =>
    resolveInitialSheetId(
      state.sheets,
      session,
      typeof window !== 'undefined' ? sheetFromUrl() : null
    )
  );

  useEffect(() => {
    setActiveSheetId((prev) =>
      resolveInitialSheetId(state.sheets, { playerSheetId: session.playerSheetId }, prev)
    );
  }, [state.sheets, session.playerSheetId]);

  useEffect(() => {
    const onSelect = (e: Event) => {
      const id = (e as CustomEvent<string>).detail;
      if (id) setActiveSheetId(id);
    };
    window.addEventListener(SELECT_SHEET_EVENT, onSelect);
    return () => window.removeEventListener(SELECT_SHEET_EVENT, onSelect);
  }, []);

  const currentSheetId = activeSheetId ?? state.sheets[0]?.id ?? '';

  const brandMark = (size: number) => (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true" className="shrink-0">
      <rect x="2" y="2" width="28" height="28" stroke="var(--z-app)" strokeWidth="2.5" />
      <path
        d="M10 10L16 23L22 10"
        stroke="var(--z-paper)"
        strokeWidth="2.6"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
    </svg>
  );

  const welcomeVisible = welcomeOpen && !loading;

  return (
    <div
      aria-hidden={welcomeVisible ? true : undefined}
      className={`app-shell flex min-h-[100dvh] bg-z-black text-z-paper ${
        welcomeVisible && !welcomeDismissible ? 'invisible' : ''
      }`}
    >
      {/* Skip-link acessível */}
      <a
        href="#main-content"
        className="no-print sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:border-2 focus:border-z-app focus:bg-z-black focus:px-3 focus:py-2 focus:font-anton focus:text-[14px] focus:text-z-app"
      >
        Pular para o conteúdo
      </a>

      {/* Desktop: menu lateral (aberto 248px / recolhido 72px) */}
      <aside
        aria-label="Menu do app"
        className={`app-sidebar no-print sticky top-0 hidden h-[100dvh] shrink-0 flex-col gap-3 overflow-y-auto overflow-x-hidden border-r-[3px] border-z-rule bg-z-black px-3 pb-4 scroll-pt-16 md:flex ${
          collapsed ? 'w-[72px]' : 'w-[248px]'
        }`}
        data-collapsed={collapsed ? 'true' : undefined}
      >
        <div className={`sticky top-0 z-10 flex h-16 shrink-0 items-center gap-3 bg-z-black ${collapsed ? 'justify-center' : 'px-1.5'}`}>
          {!collapsed ? (
            <div className="flex min-w-0 flex-col leading-tight">
              <span className="app-brand text-[32px] leading-none text-z-paper">Valgris</span>
              <span className="truncate font-typewriter text-[13px] text-z-ink3">
                {state.meta.title}
              </span>
            </div>
          ) : null}
          {!collapsed && <div className="ml-auto">{themeButton()}</div>}
          <button
            type="button"
            onClick={toggleCollapsed}
            aria-label={collapsed ? 'Expandir menu' : 'Recolher menu'}
            aria-expanded={!collapsed}
            title={collapsed ? 'Expandir menu' : 'Recolher menu'}
            className="side-group-toggle h-10"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4 shrink-0" aria-hidden={true} />
            ) : (
              <PanelLeftClose className="h-4 w-4 shrink-0" aria-hidden={true} />
            )}
          </button>
        </div>

        <nav aria-label="Módulos da campanha" className="app-nav flex flex-col gap-1">
          {collapsed && themeButton()}
          {visibleNavItems.map((item, index) => {
            const Icon = item.icon;
            const tab = item.id === 'improv' ? 'dm' : item.id;
            const active = activeTab === tab && (item.id === 'improv' ? improvOpen : !improvOpen);
            const group = item.id === 'sheets' && state.sheets.length ? 'sheets' : null;
            const groupOpen = !!group && isGroupOpen(group);
            const fixed = index < pinned.length;
            const label = `${fixed ? 'Desafixar' : 'Fixar'} ${item.label}`;
            return (
              <div key={item.id} className="flex flex-col">
                {!collapsed && (index === 0 || index === pinned.length) && (
                  <span className="notebook-section">{fixed ? 'Na sessão' : 'Acervo'}</span>
                )}
                <div className="flex items-stretch">
                  <button
                    type="button"
                    onClick={() => {
                      if (item.id === 'improv') return openImprov();
                      // Ferramentas abre a última seção que não seja o Improviso (ele tem item próprio)
                      if (item.id === 'dm' && dmSubTab === 'improv') {
                        requestDmSubTab('encounter');
                        setDmSubTab('encounter');
                      }
                      onSelectTab(item.id);
                    }}
                    onPointerEnter={() => preloadTab(tab)}
                    onFocus={() => preloadTab(tab)}
                    aria-current={active ? 'page' : undefined}
                    aria-label={collapsed ? item.label : undefined}
                    title={collapsed ? item.label : undefined}
                    className={`side-nav-btn min-w-0 flex-1 ${active ? 'is-active' : ''}`}
                  >
                    <span aria-hidden="true" className="side-nav-bar" />
                    <Icon aria-hidden={true} className="h-[18px] w-[18px] shrink-0" />
                    {!collapsed ? <span className="truncate">{item.label}</span> : null}
                  </button>
                  {group && !collapsed ? (
                    <button
                      type="button"
                      onClick={() => toggleGroup(group)}
                      aria-expanded={groupOpen}
                      aria-controls={`side-group-${group}`}
                      aria-label={`Subitens de ${item.label}`}
                      title={groupOpen ? `Esconder itens de ${item.label}` : `Mostrar itens de ${item.label}`}
                      className="side-group-toggle"
                    >
                      <ChevronDown
                        aria-hidden={true}
                        className={`h-4 w-4 ${groupOpen ? '' : '-rotate-90'}`}
                      />
                    </button>
                  ) : null}
                  {!collapsed && (
                    <button type="button" className="side-group-toggle" aria-label={label}
                      title={label} onClick={() => togglePin(item.id)}>
                      <Star aria-hidden="true" size={16} fill={fixed ? 'currentColor' : 'none'} />
                    </button>
                  )}
                </div>
                {group ? (
                  <div id={`side-group-${group}`} className="flex flex-col">
                    {groupOpen && item.id === 'sheets' ? (
                      <PartyVitalsBar
                        variant="sidebar"
                        collapsed={collapsed}
                        sheets={state.sheets}
                        activeSheetId={currentSheetId}
                        ownSheetId={session.playerSheetId}
                        isDmView={effectiveRole === 'dm'}
                        canSwitch
                        onSelectSheet={(sheetId) => {
                          setActiveSheetId(sheetId);
                          requestSheetSelection(sheetId);
                          onSelectTab('sheets');
                        }}
                      />
                    ) : null}
                  </div>
                ) : null}
              </div>
            );
          })}
        </nav>

        {isDm ? (
          <div role="group" aria-label="Acessos" className="flex flex-col">
            <button
              type="button"
              onClick={() => toggleGroup('access')}
              aria-expanded={isGroupOpen('access')}
              aria-controls="side-group-access"
              aria-label={collapsed ? 'Acessos' : undefined}
              title={
                isGroupOpen('access')
                  ? 'Esconder sussurros, links e PINs e prévia do jogador'
                  : 'Mostrar sussurros, links e PINs e prévia do jogador'
              }
              className="side-nav-btn"
            >
              <span aria-hidden="true" className="side-nav-bar" />
              <DoorOpen aria-hidden={true} className="h-[18px] w-[18px] shrink-0" />
              {!collapsed ? (
                <>
                  <span className="truncate">Acessos</span>
                  <ChevronDown
                    aria-hidden={true}
                    className={`ml-auto h-4 w-4 shrink-0 ${isGroupOpen('access') ? '' : '-rotate-90'}`}
                  />
                </>
              ) : null}
            </button>
            <div id="side-group-access" className="flex flex-col">
              {isGroupOpen('access') ? (
                <>
                  <DmWhisperButton collapsed={collapsed} />
                  {effectiveRole === 'dm' ? (
                    <button
                      type="button"
                      onClick={() => setTvOpen(true)}
                      aria-label={collapsed ? 'Modo TV' : undefined}
                      title="Controlar Cortina e cena da TV da mesa"
                      className="side-sub-btn"
                    >
                      <Monitor className="h-4 w-4 shrink-0" aria-hidden={true} />
                      {!collapsed ? <span className="truncate">Modo TV</span> : null}
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => setAccessOpen(true)}
                    aria-label={collapsed ? 'Links e PINs' : undefined}
                    title="Links da mesa e PINs dos jogadores"
                    className="side-sub-btn"
                  >
                    <Link2 className="h-4 w-4 shrink-0" aria-hidden={true} />
                    {!collapsed ? <span className="truncate">Links e PINs</span> : null}
                  </button>
                  <button
                    type="button"
                    onClick={togglePreviewAsPlayer}
                    aria-pressed={session.previewAsPlayer}
                    aria-label={
                      collapsed ? (session.previewAsPlayer ? 'Voltar DM' : 'Ver Jogador') : undefined
                    }
                    title={
                      session.previewAsPlayer
                        ? 'Sair da prévia e voltar à visão de Mestre'
                        : 'Pré-visualizar a mesa como Jogador (sem spoilers)'
                    }
                    className={`side-sub-btn ${session.previewAsPlayer ? 'text-brass' : ''}`}
                  >
                    {session.previewAsPlayer ? (
                      <EyeOff className="h-4 w-4 shrink-0" aria-hidden={true} />
                    ) : (
                      <Eye className="h-4 w-4 shrink-0" aria-hidden={true} />
                    )}
                    {!collapsed ? (
                      <span className="truncate">
                        {session.previewAsPlayer ? 'Voltar DM' : 'Ver Jogador'}
                      </span>
                    ) : null}
                  </button>
                </>
              ) : null}
            </div>
          </div>
        ) : null}

        <div className="mt-auto flex flex-col gap-1 border-t border-line-subtle pt-3">
          <div role="group" aria-label="Outros" className="flex flex-col gap-1">
            {!collapsed ? (
              <span className="px-2 font-anton text-[13px] uppercase text-z-ink3">Outros</span>
            ) : null}
            <button
              type="button"
              onClick={() => setLegibilityOpen(true)}
              aria-haspopup="dialog"
              aria-label={collapsed ? 'Acessibilidade' : undefined}
              title="Tamanho do texto e contraste"
              className="side-tool"
            >
              <ALargeSmall className="h-4 w-4 shrink-0" aria-hidden={true} />
              {!collapsed ? <span>Acessibilidade</span> : null}
            </button>
            {wakeLock.supported ? (
              <button
                type="button"
                onClick={wakeLock.toggle}
                aria-pressed={wakeLock.enabled}
                aria-label={collapsed ? (wakeLock.enabled ? 'Tela ativa ligada' : 'Manter tela ativa') : undefined}
                title={wakeLock.enabled ? 'Desligar bloqueio de descanso de tela' : 'Impedir a tela de apagar na mesa'}
                className={`side-tool ${wakeLock.enabled ? 'text-z-app' : ''}`}
              >
                <Smartphone className="h-4 w-4 shrink-0" aria-hidden={true} />
                {!collapsed ? (
                  <>
                    <span>Tela ativa</span>
                    {wakeLock.enabled ? (
                      <span className="ml-auto font-anton text-[13px] uppercase text-z-app">ON</span>
                    ) : null}
                  </>
                ) : null}
              </button>
            ) : null}
            {onOpenQuickRules ? (
              <button
                type="button"
                onClick={onOpenQuickRules}
                aria-haspopup="dialog"
                aria-label={collapsed ? 'Regras OP2' : undefined}
                title={effectiveRole === 'dm' ? 'Consultar regras rápidas OP2' : 'Buscar regras rápidas OP2 (Cmd+K / Ctrl+K)'}
                className="side-tool"
              >
                <BookOpen className="h-4 w-4 shrink-0" aria-hidden={true} />
                {!collapsed ? (
                  <>
                    <span>Regras OP2</span>
                    {effectiveRole !== 'dm' ? (
                      <kbd className="ml-auto font-ui text-[13px] text-ink-muted">⌘K</kbd>
                    ) : null}
                  </>
                ) : null}
              </button>
            ) : null}
            {effectiveRole === 'dm' && onOpenCommandPalette ? (
              <button
                type="button"
                onClick={onOpenCommandPalette}
                aria-label="Buscar ⌘K"
                title="Buscar ameaças, cartas, regras, hexes… (Cmd+K / Ctrl+K)"
                className="side-tool"
              >
                <Search className="h-4 w-4 shrink-0 text-brass" aria-hidden={true} />
                {!collapsed ? (
                  <>
                    <span>Buscar</span>
                    <kbd className="ml-auto font-ui text-[13px] text-ink-muted">⌘K</kbd>
                  </>
                ) : null}
              </button>
            ) : null}
          </div>

          {/* Estado do sync só aparece quando há problema (sem internet, erro, desconectado) */}
          <div
            className={
              syncProblem ? `flex h-10 items-center ${collapsed ? 'justify-center' : 'px-2'}` : 'sr-only'
            }
          >
            <SyncStatusBadge sync={sync} saving={saving} compact={collapsed} problemsOnly />
          </div>

          <button
            type="button"
            onClick={openSwitch}
            aria-label={collapsed ? `${roleLabel}: trocar quem está jogando` : undefined}
            title="Trocar entre Mestre e Jogador"
            className="side-tool h-12 border-2 border-z-rule"
          >
            <span
              aria-hidden="true"
              className={`grid h-6 w-6 shrink-0 place-items-center font-anton text-[14px] text-z-black ${
                effectiveRole === 'dm' ? 'bg-z-app' : 'bg-z-paper'
              }`}
            >
              {roleLabel.slice(0, 1)}
            </span>
            {!collapsed ? (
              <span className="flex min-w-0 flex-col text-left leading-tight">
                <span className="truncate font-anton text-[14px] text-z-paper">{roleLabel}</span>
                <span className="font-typewriter text-[13px] text-z-ink3">trocar</span>
              </span>
            ) : null}
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
      {/* Celular: topo enxuto (marca + status) */}
      <header
        className="app-topbar no-print sticky top-0 z-40 border-b-[3px] border-z-rule bg-z-black md:hidden"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        <div className="flex h-[52px] items-center justify-between gap-2 px-4">
          <div className="flex items-center gap-2">
            {brandMark(22)}
            <span className="app-brand text-[22px] leading-none text-z-paper">Valgris</span>
          </div>
          {themeButton()}
          <SyncStatusBadge sync={sync} saving={saving} problemsOnly />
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
              className="z-btn-ghost p-1 text-z-ink3"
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

      {/* Celular: abas embaixo no estilo Zine (§4.1 / 04-celular-vigilante.png) */}
      <nav
        aria-label="Módulos da campanha (mobile)"
        className="app-bottom-nav no-print fixed inset-x-0 bottom-0 z-40 grid border-t-[3px] border-[var(--main)] bg-z-black md:hidden"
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
              className={`relative flex h-16 min-w-0 flex-col items-center justify-center gap-1 px-1 text-[14px] leading-none ${
                active ? 'bg-[var(--main)] text-z-black' : 'bg-z-black text-z-ink3'
              }`}
            >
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
          className={`relative flex h-16 min-w-0 flex-col items-center justify-center gap-1 px-1 text-[14px] leading-none ${
            moreOpen || (activeTab === 'dm' && !moreOpen)
              ? 'bg-[var(--main)] text-z-black'
              : 'bg-z-black text-z-ink3'
          }`}
        >
          <Menu aria-hidden={true} className="h-[18px] w-[18px] shrink-0" />
          <span className="max-w-full truncate">Mais</span>
        </button>
      </nav>

      {moreOpen ? (
        <div className="no-print fixed inset-0 z-[39] md:hidden" onClick={() => setMoreOpen(false)}>
          <div aria-hidden="true" className="absolute inset-0 bg-z-black/80" />
          <div
            role="dialog"
            aria-label="Mais opções"
            className="more-sheet absolute inset-x-0 flex flex-col gap-0.5 border-t-[3px] border-[var(--main)] bg-surface px-2 pb-3 pt-3"
            style={{ bottom: 'var(--mobile-nav-h)' }}
            onClick={(e) => e.stopPropagation()}
          >
            {effectiveRole === 'dm' ? (
              <button
                type="button"
                className="more-row"
                aria-current={activeTab === 'dm' && !improvOpen ? 'page' : undefined}
                onClick={() => {
                  setMoreOpen(false);
                  if (dmSubTab === 'improv') {
                    requestDmSubTab('encounter');
                    setDmSubTab('encounter');
                  }
                  onSelectTab('dm');
                }}
              >
                <ShieldAlert className="h-5 w-5 shrink-0" aria-hidden={true} />
                Ferramentas
              </button>
            ) : null}
            {effectiveRole === 'dm' ? (
              <button
                type="button"
                className="more-row"
                aria-current={improvOpen ? 'page' : undefined}
                onClick={() => {
                  setMoreOpen(false);
                  requestImprov({ section: 'tabelas' });
                  setDmSubTab('improv');
                  onSelectTab('dm');
                }}
              >
                <Sparkles className="h-5 w-5 shrink-0 text-brass" aria-hidden={true} />
                Improviso
              </button>
            ) : null}
            {onOpenQuickRules ? (
              <button
                type="button"
                onClick={onOpenQuickRules}
                aria-haspopup="dialog"
                aria-label={collapsed ? 'Regras OP2' : undefined}
                title={effectiveRole === 'dm' ? 'Consultar regras rápidas OP2' : 'Buscar regras rápidas OP2 (Cmd+K / Ctrl+K)'}
                className="side-tool"
              >
                <BookOpen className="h-4 w-4 shrink-0" aria-hidden={true} />
                {!collapsed ? (
                  <>
                    <span>Regras OP2</span>
                    {effectiveRole !== 'dm' ? (
                      <kbd className="ml-auto font-ui text-[13px] text-ink-muted">⌘K</kbd>
                    ) : null}
                  </>
                ) : null}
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
                Buscar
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
            {onOpenQuickRules ? (
              <button
                type="button"
                className="more-row"
                aria-haspopup="dialog"
                onClick={() => {
                  setMoreOpen(false);
                  onOpenQuickRules();
                }}
              >
                <BookOpen className="h-5 w-5 shrink-0" aria-hidden={true} />
                Regras OP2
              </button>
            ) : null}
            <button
              type="button"
              className="more-row"
              aria-haspopup="dialog"
              onClick={() => {
                setMoreOpen(false);
                setLegibilityOpen(true);
              }}
            >
              <ALargeSmall className="h-5 w-5 shrink-0" aria-hidden={true} />
              Acessibilidade
            </button>
            {wakeLock.supported ? (
              <button
                type="button"
                className="more-row"
                aria-pressed={wakeLock.enabled}
                onClick={() => {
                  wakeLock.toggle();
                  setMoreOpen(false);
                }}
              >
                <Smartphone className={`h-5 w-5 shrink-0 ${wakeLock.enabled ? 'text-z-app' : ''}`} aria-hidden={true} />
                {wakeLock.enabled ? 'Tela ativa (ligada)' : 'Manter tela ativa'}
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

      {legibilityOpen ? <LegibilityDialog onClose={() => setLegibilityOpen(false)} /> : null}
      <TvControlModal open={tvOpen} onClose={() => setTvOpen(false)} />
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
      <SessionFeedbackPrompt />
    </div>
  );
};
