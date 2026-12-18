import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Dices,
  EyeOff,
  FilePlus2,
  MapPin,
  MessageSquare,
  Search,
  ShieldAlert,
  Swords,
  X,
} from 'lucide-react';
import { addThreatToEncounter } from '../features/dm/dm-utils';
import { requestSheetSelection } from '../lib/hotkeys';
import { requestImprov } from '../lib/improv-nav';
import { executeOp2Roll } from '../lib/op2-rules';
import { appendLog } from '../lib/session-log';
import { useCampaign } from '../lib/store';
import {
  CATEGORY_MAP,
  COMMAND_CATEGORIES,
  buildCommandPaletteItems,
  countMatchesByCategory,
  parsePaletteSlashCommand,
  searchCommandPaletteItems,
  type CommandCategoryFilter,
  type CommandPaletteItem,
} from '../lib/command-palette';
import type { AppTab } from '../types';
import { QuickPeekContent } from './CommandPaletteQuickPeek';

// ── Modal Principal ──────────────────────────────────────────────────────────

export interface CommandPaletteModalProps {
  open: boolean;
  onClose: () => void;
  onSelectTab: (tab: AppTab) => void;
}

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  open,
  onClose,
  onSelectTab,
}) => {
  const { rawState, effectiveRole, updateCampaign, appendRoll, sendWhisper } = useCampaign();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<CommandCategoryFilter>('all');
  const [activeIndex, setActiveIndex] = useState(0);
  const [mobileShowPreview, setMobileShowPreview] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [quickWhisperText, setQuickWhisperText] = useState('');

  const inputRef = useRef<HTMLInputElement>(null);
  const activeOptionRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const isDmActive = effectiveRole === 'dm';

  const allItems = useMemo(
    () => (isDmActive && open ? buildCommandPaletteItems(rawState, effectiveRole) : []),
    [rawState, effectiveRole, isDmActive, open]
  );

  const slashCmd = useMemo(
    () => (isDmActive && open ? parsePaletteSlashCommand(query, rawState.sheets) : null),
    [isDmActive, open, query, rawState.sheets]
  );

  const results = useMemo(
    () => searchCommandPaletteItems(allItems, query, category),
    [allItems, query, category]
  );

  const counts = useMemo(() => countMatchesByCategory(allItems, query), [allItems, query]);

  const clampedIndex = results.length > 0 ? Math.min(activeIndex, results.length - 1) : -1;
  const selectedItem = clampedIndex >= 0 ? results[clampedIndex].item : null;

  // Foca a busca ao abrir e devolve o foco ao elemento anterior ao fechar
  useEffect(() => {
    if (!open || !isDmActive) return;
    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setQuery('');
    setCategory('all');
    setActiveIndex(0);
    setMobileShowPreview(false);
    setActionFeedback(null);
    setQuickWhisperText('');

    const frame = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => {
      window.cancelAnimationFrame(frame);
      previousFocusRef.current?.focus?.();
    };
  }, [open, isDmActive]);

  // Mantém item selecionado visível na lista ao usar setas
  useEffect(() => {
    activeOptionRef.current?.scrollIntoView({ block: 'nearest' });
  }, [clampedIndex]);

  const executeSlashCommand = useCallback(async () => {
    if (!slashCmd) return;
    if (slashCmd.kind === 'note') {
      await updateCampaign((prev) =>
        prev.dm ? { ...prev, dm: appendLog(prev.dm, 'caso', slashCmd.text) } : prev
      );
      setActionFeedback(`Nota salva no diário: “${slashCmd.text}”`);
      setQuery('');
      return;
    }
    if (slashCmd.kind === 'roll') {
      const rolled = executeOp2Roll({
        actorName: 'Mestre',
        label: `Rolagem rápida (${slashCmd.dice.join(' + ')})`,
        dice: slashCmd.dice,
        dt: slashCmd.dt,
        secret: true,
      });
      await appendRoll(rolled);
      const vals = rolled.dice.map((d) => d.value).join('+');
      const dtText = rolled.dt !== undefined ? ` · DT ${rolled.dt} ${rolled.success ? '✓' : '✗'}` : '';
      setActionFeedback(
        `Rolagem secreta: ${rolled.total} (${vals} · RA ${rolled.ra} / RB ${rolled.rb}${dtText})`
      );
      setQuery('');
      return;
    }
    if (slashCmd.kind === 'whisper') {
      const sent = await sendWhisper({
        targetSheetId: slashCmd.targetSheetId,
        kind: 'note',
        text: slashCmd.text,
      });
      if (sent) {
        setActionFeedback(`Sussurro enviado para ${slashCmd.targetName}.`);
        setQuery('');
      }
    }
  }, [slashCmd, updateCampaign, appendRoll, sendWhisper]);

  const handleQuickAddThreat = useCallback(
    async (item: CommandPaletteItem) => {
      if (item.payload.kind !== 'threat') return;
      const threat = item.payload.data;
      await updateCampaign((prev) =>
        prev.dm
          ? {
              ...prev,
              dm: { ...prev.dm, encounter: addThreatToEncounter(prev.dm.encounter, threat, 1) },
            }
          : prev
      );
      setActionFeedback(`+1 ${threat.name} adicionado ao Encontro atual.`);
    },
    [updateCampaign]
  );

  const handleQuickAddPoi = useCallback(
    async (item: CommandPaletteItem) => {
      if (item.payload.kind !== 'poi') return;
      const poi = item.payload.data;
      await updateCampaign((prev) => {
        if (!prev.dm) return prev;
        const cur = prev.dm.encounter.poiIds ?? [];
        if (cur.includes(poi.id)) return prev;
        return {
          ...prev,
          dm: {
            ...prev.dm,
            encounter: { ...prev.dm.encounter, poiIds: [...cur, poi.id] },
          },
        };
      });
      setActionFeedback(`“${poi.name}” colocado na cena atual.`);
    },
    [updateCampaign]
  );

  const handleQuickBlindCheck = useCallback(
    async (sheetId: string, sheetName: string) => {
      const sent = await sendWhisper({
        targetSheetId: sheetId,
        kind: 'blind_roll',
        skillHint: 'percepcao',
        attrHint: 'mente',
        text: 'O Mestre pediu uma rolagem secreta de Percepção.',
      });
      if (sent) setActionFeedback(`Rolagem cega (Percepção) pedida para ${sheetName}.`);
    },
    [sendWhisper]
  );

  const handleQuickSheetWhisper = useCallback(
    async (sheetId: string, sheetName: string) => {
      const text = quickWhisperText.trim();
      if (!text) return;
      const sent = await sendWhisper({ targetSheetId: sheetId, kind: 'note', text });
      if (sent) {
        setQuickWhisperText('');
        setActionFeedback(`Sussurro enviado para ${sheetName}.`);
      }
    },
    [quickWhisperText, sendWhisper]
  );

  const handleNavigateToItem = useCallback(
    (item: CommandPaletteItem | null) => {
      if (!item?.targetTab) return;
      if (item.targetSheetId) {
        requestSheetSelection(item.targetSheetId);
      }
      if (item.improv) {
        requestImprov(item.improv);
      }
      onSelectTab(item.targetTab);
      onClose();
    },
    [onSelectTab, onClose]
  );

  // Trocar de categoria devolve o foco à busca: setas, Enter e digitação continuam valendo
  const pickCategory = (next: CommandCategoryFilter) => {
    setCategory(next);
    setActiveIndex(0);
    setMobileShowPreview(false);
    inputRef.current?.focus();
  };

  // Ao rolar a lista pelas setas, o item sob o mouse parado recebe mouseenter: só o
  // movimento real do mouse muda o destaque, senão as setas "voltam" ao item do cursor
  const lastPointer = useRef<{ x: number; y: number } | null>(null);
  const handleOptionPointerMove = (e: React.PointerEvent, idx: number) => {
    const prev = lastPointer.current;
    lastPointer.current = { x: e.clientX, y: e.clientY };
    if (prev && prev.x === e.clientX && prev.y === e.clientY) return;
    if (idx !== clampedIndex) setActiveIndex(idx);
  };

  // Atalhos de teclado dentro da paleta
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
        return;
      }

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (results.length > 0) {
          setActiveIndex((prev) => (prev + 1) % results.length);
        }
        return;
      }

      if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (results.length > 0) {
          setActiveIndex((prev) => (prev - 1 + results.length) % results.length);
        }
        return;
      }

      if (e.key === 'Enter' && document.activeElement === inputRef.current) {
        if (slashCmd) {
          e.preventDefault();
          void executeSlashCommand();
          return;
        }
        if (selectedItem) {
          e.preventDefault();
          handleNavigateToItem(selectedItem);
        }
      }
    },
    [onClose, results.length, selectedItem, handleNavigateToItem, slashCmd, executeSlashCommand]
  );

  // BLOQUEIO ANTI-SPOILER: jamais renderiza para jogador ou DM em modo prévia
  if (!open || !isDmActive) return null;

  const modalContent = (
    <div
      className="no-print fixed inset-0 z-50 flex items-start justify-center bg-black/85 p-3 pt-[4dvh] sm:p-6 sm:pt-[7dvh]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cmd-palette-title"
        onKeyDown={handleKeyDown}
        className="z-panel z-panel--shadow flex h-[min(86dvh,700px)] w-full max-w-5xl flex-col overflow-hidden text-z-paper"
      >
        <h2 id="cmd-palette-title" className="sr-only">
          Buscar (só Mestre)
        </h2>

        {/* Barra de busca */}
        <div className="flex items-center gap-3 border-b-[3px] border-z-rule px-4 py-3 sm:px-5">
          <Search className="h-4 w-4 shrink-0 text-z-app" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
              setMobileShowPreview(false);
            }}
            role="combobox"
            aria-expanded="true"
            aria-controls="cmd-palette-listbox"
            aria-activedescendant={selectedItem ? `cmd-opt-${selectedItem.id}` : undefined}
            aria-label="Buscar ameaças, POIs, cartas, hexes, alas, PJs ou regras OP2"
            placeholder="Buscar ou comandar: /nota …, /r d8+d6, /w <PJ> …"
            className="min-w-0 flex-1 bg-transparent font-typewriter text-[16px] text-z-paper placeholder:text-z-ink3 focus:outline-none"
          />
          {query ? (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setActiveIndex(0);
                inputRef.current?.focus();
              }}
              className="z-btn-ghost ctl-sm"
              aria-label="Limpar busca"
            >
              Limpar
            </button>
          ) : null}
          <span className="z-tag z-tag--pink hidden text-[13px] sm:inline-flex sm:items-center sm:gap-1">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Só DM</span>
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar paleta (Esc)"
            className="z-btn-ghost inline-flex h-8 w-8 items-center justify-center p-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Barra de ação direta (comando /nota, /r, /w ou feedback) */}
        {slashCmd ? (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b-[2px] border-z-app bg-surface px-4 py-2 sm:px-5">
            <div className="flex min-w-0 items-center gap-2 font-typewriter text-[14px] text-z-paper">
              {slashCmd.kind === 'note' ? <FilePlus2 className="h-4 w-4 shrink-0 text-z-app" aria-hidden="true" /> : null}
              {slashCmd.kind === 'roll' ? <Dices className="h-4 w-4 shrink-0 text-z-app" aria-hidden="true" /> : null}
              {slashCmd.kind === 'whisper' ? <MessageSquare className="h-4 w-4 shrink-0 text-z-app2" aria-hidden="true" /> : null}
              <span className="truncate">
                {slashCmd.kind === 'note' && `Gravar nota no diário: “${slashCmd.text}”`}
                {slashCmd.kind === 'roll' &&
                  `Rolar secreto: ${slashCmd.dice.join(' + ')}${slashCmd.dt ? ` · DT ${slashCmd.dt}` : ''}`}
                {slashCmd.kind === 'whisper' && `Sussurrar para ${slashCmd.targetName}: “${slashCmd.text}”`}
              </span>
            </div>
            <button
              type="button"
              onClick={() => void executeSlashCommand()}
              className="z-btn-primary ctl-sm shrink-0"
            >
              Executar (Enter)
            </button>
          </div>
        ) : actionFeedback ? (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center justify-between gap-2 border-b-[2px] border-z-rule bg-surface px-4 py-2 font-typewriter text-[13px] text-z-app sm:px-5"
          >
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
              {actionFeedback}
            </span>
            <button
              type="button"
              onClick={() => setActionFeedback(null)}
              aria-label="Dispensar confirmação"
              className="z-btn-ghost p-1"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ) : null}

        {/* Filtros por categoria */}
        <div
          role="tablist"
          aria-label="Filtrar por categoria"
          className="scroll-strip flex items-center gap-1.5 overflow-x-auto border-b-[2px] border-z-rule bg-z-black px-4 py-2 sm:px-5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={category === 'all'}
            onClick={() => pickCategory('all')}
            className={`z-btn ctl-sm shrink-0 tabular-nums ${
              category === 'all' ? 'is-active' : ''
            }`}
          >
            <span>Tudo</span>
            <span className={category === 'all' ? 'text-z-black' : 'text-z-ink3'}>{counts.all}</span>
          </button>

          {COMMAND_CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const active = category === cat.id;
            const count = counts[cat.id];
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => pickCategory(cat.id)}
                className={`z-btn ctl-sm shrink-0 tabular-nums ${
                  active ? 'is-active' : ''
                } ${count === 0 && !active ? 'opacity-50' : ''}`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{cat.shortLabel}</span>
                <span className={active ? 'text-z-black' : 'text-z-ink3'}>{count}</span>
              </button>
            );
          })}
        </div>

        {/* Corpo em 2 painéis */}
        <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[minmax(0,0.95fr)_minmax(0,1.15fr)]">
          {/* Painel Esquerdo: Lista de Resultados */}
          <div
            id="cmd-palette-listbox"
            role="listbox"
            aria-label="Resultados da busca"
            className={`min-h-0 overflow-y-auto border-z-rule md:border-r-[3px] ${
              mobileShowPreview ? 'hidden md:block' : 'block'
            }`}
          >
            {results.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center px-6 py-12 text-center">
                <p className="font-anton text-[18px] text-z-paper">
                  Nenhum registro encontrado
                </p>
                <p className="mt-1.5 max-w-xs text-[14px] text-z-ink3">
                  Tente outro termo ou mude o filtro de categoria acima.
                </p>
              </div>
            ) : (
              <div className="divide-y-[2px] divide-z-rule p-1.5">
                {results.map(({ item }, idx) => {
                  const active = idx === clampedIndex;
                  const meta = CATEGORY_MAP[item.category];
                  const Icon = meta.icon;
                  return (
                    <button
                      key={item.id}
                      id={`cmd-opt-${item.id}`}
                      ref={active ? activeOptionRef : undefined}
                      type="button"
                      role="option"
                      aria-selected={active}
                      onPointerMove={(e) => handleOptionPointerMove(e, idx)}
                      onClick={() => {
                        setActiveIndex(idx);
                        if (window.innerWidth < 768) {
                          setMobileShowPreview(true);
                        } else {
                          handleNavigateToItem(item);
                        }
                      }}
                      className={`relative flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors duration-100 ${
                        active ? 'bg-z-app text-z-black' : 'text-z-ink2 hover:bg-surface-hover'
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          active ? 'text-z-black' : item.isSecret ? 'text-z-app2' : 'text-z-ink3'
                        }`}
                        aria-hidden="true"
                      />
                      <div className="min-w-0 flex-1">
                        <div className={`truncate font-anton text-[15px] leading-snug ${active ? 'text-z-black' : 'text-z-paper'}`}>
                          {item.title}
                        </div>
                        <div className={`truncate text-[13px] ${active ? 'text-z-black/80' : 'text-z-ink3'}`}>
                          {item.subtitle}
                        </div>
                      </div>
                      {item.badge ? (
                        <span
                          className={`shrink-0 border-[2px] px-2 py-0.5 font-anton text-[13px] tabular-nums ${
                            active
                              ? 'border-z-black bg-z-black text-z-app'
                              : item.isSecret
                                ? 'border-z-app2 bg-z-black text-z-app2'
                                : 'border-z-rule bg-z-black text-z-ink2'
                          }`}
                        >
                          {item.badge}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Painel Direito: Quick Peek ao Vivo */}
          <div
            className={`min-h-0 flex-col overflow-hidden bg-z-black ${
              mobileShowPreview ? 'flex' : 'hidden md:flex'
            }`}
          >
            {selectedItem ? (
              <>
                <div className="flex items-start justify-between gap-3 border-b-[2px] border-z-rule px-5 py-4">
                  <div className="min-w-0 flex-1">
                    {mobileShowPreview ? (
                      <button
                        type="button"
                        onClick={() => setMobileShowPreview(false)}
                        className="z-btn-ghost ctl-sm mb-2 -ml-2 md:hidden"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Voltar aos resultados</span>
                      </button>
                    ) : null}
                    <div className="mb-1 flex items-center gap-2 font-anton text-[13px] text-z-ink3">
                      <span>{CATEGORY_MAP[selectedItem.category].label}</span>
                      {selectedItem.isSecret ? (
                        <span className="text-z-app2">· Info do Mestre</span>
                      ) : null}
                    </div>
                    <h3 className="font-anton text-[22px] leading-tight text-z-paper">
                      {selectedItem.title}
                    </h3>
                    <p className="mt-1 text-[13px] text-z-ink3">{selectedItem.subtitle}</p>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                    {selectedItem.payload.kind === 'threat' ? (
                      <button
                        type="button"
                        onClick={() => void handleQuickAddThreat(selectedItem)}
                        className="z-btn ctl-sm gap-1 border-z-app2 text-z-app2"
                        title="Adicionar 1 instância desta ameaça ao encontro atual"
                      >
                        <Swords className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>+1 Encontro</span>
                      </button>
                    ) : null}
                    {selectedItem.payload.kind === 'poi' ? (
                      <button
                        type="button"
                        onClick={() => void handleQuickAddPoi(selectedItem)}
                        className="z-btn ctl-sm gap-1"
                        title="Vincular este desafio à cena atual"
                      >
                        <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>Pôr na cena</span>
                      </button>
                    ) : null}
                    {selectedItem.targetTab ? (
                      <button
                        type="button"
                        onClick={() => handleNavigateToItem(selectedItem)}
                        className="z-btn-primary ctl-sm shrink-0"
                      >
                        <span>{selectedItem.targetTabLabel ?? 'Ir para aba'}</span>
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      </button>
                    ) : null}
                  </div>
                </div>

                {selectedItem.payload.kind === 'sheet' ? (
                  <div className="flex flex-wrap items-center gap-2 border-b-[2px] border-z-rule bg-surface px-5 py-2.5">
                    <input
                      type="text"
                      value={quickWhisperText}
                      onChange={(e) => setQuickWhisperText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && selectedItem.payload.kind === 'sheet') {
                          e.preventDefault();
                          e.stopPropagation();
                          void handleQuickSheetWhisper(selectedItem.payload.data.id, selectedItem.payload.data.name);
                        }
                      }}
                      placeholder={`Sussurro rápido para ${selectedItem.payload.data.name}…`}
                      aria-label={`Sussurro rápido para ${selectedItem.payload.data.name}`}
                      className="z-input min-w-[160px] flex-1 px-2.5 py-1 text-[13px]"
                    />
                    <button
                      type="button"
                      disabled={!quickWhisperText.trim()}
                      onClick={() => {
                        if (selectedItem.payload.kind === 'sheet') {
                          void handleQuickSheetWhisper(selectedItem.payload.data.id, selectedItem.payload.data.name);
                        }
                      }}
                      className="z-btn ctl-sm gap-1"
                    >
                      <MessageSquare className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>Sussurrar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (selectedItem.payload.kind === 'sheet') {
                          void handleQuickBlindCheck(selectedItem.payload.data.id, selectedItem.payload.data.name);
                        }
                      }}
                      className="z-btn ctl-sm gap-1 border-z-app2 text-z-app2"
                      title="Pedir rolagem cega de Percepção"
                    >
                      <EyeOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>Cega</span>
                    </button>
                  </div>
                ) : null}

                <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
                  <QuickPeekContent item={selectedItem} />
                </div>
              </>
            ) : (
              <div className="flex h-full items-center justify-center px-6 text-center text-[14px] text-z-ink3">
                Selecione um resultado à esquerda para consulta rápida sem trocar de aba.
              </div>
            )}
          </div>
        </div>

        {/* Rodapé com atalhos */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t-[3px] border-z-rule bg-z-black px-4 py-2 text-[13px] text-z-ink3 sm:px-5">
          <div className="flex flex-wrap items-center gap-3">
            <span>
              <kbd className="border-[2px] border-z-rule bg-surface px-1.5 py-0.5 font-anton text-[13px] text-z-paper">
                ↑↓
              </kbd>{' '}
              navegar
            </span>
            <span>
              <kbd className="border-[2px] border-z-rule bg-surface px-1.5 py-0.5 font-anton text-[13px] text-z-paper">
                Enter
              </kbd>{' '}
              abrir aba
            </span>
            <span>
              <kbd className="border-[2px] border-z-rule bg-surface px-1.5 py-0.5 font-anton text-[13px] text-z-paper">
                Esc
              </kbd>{' '}
              fechar
            </span>
          </div>
          <span className="tabular-nums">
            {results.length} {results.length === 1 ? 'resultado' : 'resultados'}
          </span>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
