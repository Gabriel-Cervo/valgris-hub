import React, { useEffect, useMemo, useState } from 'react';
import { Copy, Dices, Edit3, Pin, Plus, RefreshCw, Search, Trash2 } from 'lucide-react';
import { restoreAt, useUndoToast } from '../../../components/UndoToast';
import { allTables, FACTORY_TABLE_IDS } from '../../../lib/factory-tables';
import { exportTableToMarkdown } from '../../../lib/obsidian-exporter';
import { diceLabel, rollTable, type TableRollResult } from '../../../lib/roll-tables';
import { appendLog } from '../../../lib/session-log';
import type { DmState, RollTable } from '../../../types';
import type { UpdateDm } from './improv-types';
import { TableEditorModal } from './TableEditorModal';

interface TablesPanelProps {
  dm: DmState;
  onUpdateDm: UpdateDm;
  /** Tabela pedida de fora (Cmd+K): abre já rolada */
  openTableId?: string | null;
  onOpened?: () => void;
}

function normalize(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

export const TablesPanel: React.FC<TablesPanelProps> = ({ dm, onUpdateDm, openTableId, onOpened }) => {
  const offerUndo = useUndoToast();
  const tables = useMemo(() => allTables(dm.tables), [dm.tables]);
  const [category, setCategory] = useState<string>('todas');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [result, setResult] = useState<TableRollResult | null>(null);
  const [pinnedKey, setPinnedKey] = useState<string | null>(null);
  const [editing, setEditing] = useState<RollTable | 'new' | null>(null);
  const [copied, setCopied] = useState(false);

  const categories = useMemo(
    () => ['todas', ...Array.from(new Set(tables.map((t) => t.category ?? 'sem categoria')))],
    [tables]
  );

  const visible = useMemo(() => {
    const q = normalize(query.trim());
    return tables.filter((t) => {
      if (category !== 'todas' && (t.category ?? 'sem categoria') !== category) return false;
      return !q || normalize(`${t.name} ${t.category ?? ''} ${t.region ?? ''}`).includes(q);
    });
  }, [tables, category, query]);

  const selected = tables.find((t) => t.id === selectedId) ?? null;

  useEffect(() => {
    if (!openTableId) return;
    const target = tables.find((t) => t.id === openTableId);
    if (target) {
      setSelectedId(target.id);
      setResult(rollTable(target));
      setPinnedKey(null);
    }
    onOpened?.();
  }, [openTableId, tables, onOpened]);

  const roll = (table: RollTable) => {
    setSelectedId(table.id);
    setResult(rollTable(table));
    setPinnedKey(null);
  };

  const pin = () => {
    if (!selected || !result?.entry) return;
    const key = `${selected.id}:${result.roll}:${result.text}`;
    if (pinnedKey === key) return;
    onUpdateDm((prev) => appendLog(prev, 'tabela', `${selected.name}: ${result.text} (${result.label})`));
    setPinnedKey(key);
  };

  const saveTable = (table: RollTable) => {
    onUpdateDm((prev) => {
      const list = prev.tables ?? [];
      const exists = list.some((t) => t.id === table.id);
      return { ...prev, tables: exists ? list.map((t) => (t.id === table.id ? table : t)) : [...list, table] };
    });
    setEditing(null);
    setSelectedId(table.id);
    setResult(null);
  };

  const duplicate = (table: RollTable) => {
    const copy: RollTable = {
      ...table,
      id: `tabela-${Date.now().toString(36)}`,
      name: `${table.name} (minha)`,
      origin: 'custom',
    };
    saveTable(copy);
  };

  const remove = (table: RollTable) => {
    const list = dm.tables ?? [];
    const index = list.findIndex((t) => t.id === table.id);
    onUpdateDm((prev) => ({ ...prev, tables: (prev.tables ?? []).filter((t) => t.id !== table.id) }));
    setSelectedId(null);
    setResult(null);
    offerUndo(
      <>
        <strong className="font-medium">{table.name}</strong> foi apagada.
      </>,
      () =>
        onUpdateDm((prev) => ({ ...prev, tables: restoreAt(prev.tables ?? [], index, table) }))
    );
  };

  const copyBlock = async (table: RollTable) => {
    try {
      await navigator.clipboard.writeText(exportTableToMarkdown(table));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Sem permissão de área de transferência: nada a fazer
    }
  };

  const isFactory = (t: RollTable) => FACTORY_TABLE_IDS.has(t.id) && t.origin === 'fabrica';

  return (
    <section aria-label="Tabelas roláveis" className="grid items-start gap-6 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-z-ink3" aria-hidden="true" />
            <input
              type="search"
              aria-label="Buscar tabela"
              placeholder="Buscar tabela…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="z-input w-full py-1.5 pl-8 pr-2 text-[14px]"
            />
          </div>
          <button type="button" onClick={() => setEditing('new')} className="z-btn ctl-md gap-1.5">
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            Nova
          </button>
        </div>

        <div role="group" aria-label="Categoria" className="flex flex-wrap gap-1.5">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={category === c}
              onClick={() => setCategory(c)}
              className={`z-btn ctl-sm ${category === c ? 'is-active' : ''}`}
            >
              {c}
            </button>
          ))}
        </div>

        <ul className="max-h-[52dvh] divide-y-2 divide-z-rule overflow-y-auto border-y-2 border-z-rule">
          {visible.map((t) => (
            <li key={t.id}>
              <button
                type="button"
                onClick={() => roll(t)}
                aria-pressed={selectedId === t.id}
                className={`flex w-full items-center justify-between gap-3 px-2 py-2.5 text-left hover:bg-z-surface ${
                  selectedId === t.id ? 'bg-z-surface' : ''
                }`}
              >
                <span className="min-w-0">
                  <span className="block truncate font-anton text-[16px] uppercase tracking-[0.03em] text-z-paper">{t.name}</span>
                  <span className="block truncate font-typewriter text-[13px] text-z-ink3">
                    {t.origin === 'fabrica' ? 'de fábrica' : t.origin === 'vault' ? 'do Obsidian' : 'sua'}
                    {t.region ? ` · ${t.region}` : ''}
                  </span>
                </span>
                <span className="z-tag--outline shrink-0 tabular-nums">{diceLabel(t.dice)}</span>
              </button>
            </li>
          ))}
          {visible.length === 0 ? (
            <li className="px-2 py-6 text-center font-typewriter text-[13px] text-z-ink3">Nenhuma tabela encontrada.</li>
          ) : null}
        </ul>
      </div>

      <div className="min-w-0">
        {selected ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="z-title text-[28px] leading-none text-z-paper">{selected.name}</h2>
                <p className="mt-1 font-typewriter text-[13px] text-z-ink3">
                  {diceLabel(selected.dice)}
                  {selected.category ? ` · ${selected.category}` : ''}
                  {selected.region ? ` · ${selected.region}` : ''}
                  {selected.element ? ` · ${selected.element}` : ''}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {isFactory(selected) ? (
                  <button type="button" onClick={() => duplicate(selected)} className="z-btn ctl-sm gap-1.5">
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    Duplicar para editar
                  </button>
                ) : (
                  <>
                    <button type="button" onClick={() => setEditing(selected)} className="z-btn ctl-sm gap-1.5">
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(selected)}
                      className="z-btn-ghost flex h-8 w-8 items-center justify-center p-0 hover:text-z-app2"
                      aria-label={`Apagar ${selected.name}`}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </>
                )}
                <button type="button" onClick={() => void copyBlock(selected)} className="z-btn ctl-sm gap-1.5" title="Copia o bloco tabela para colar no Obsidian">
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  {copied ? 'Copiado' : 'Copiar .md'}
                </button>
              </div>
            </div>

            <div
              role="status"
              aria-live="polite"
              className="z-panel border-l-[6px] border-l-z-app px-4 py-5"
            >
              {result?.entry ? (
                <>
                  <span className="z-tag tabular-nums">{result.label}</span>
                  <p className="mt-3 font-typewriter text-[20px] leading-snug text-z-paper">{result.text}</p>
                </>
              ) : (
                <p className="font-typewriter text-[15px] text-z-ink3">Toque em Rolar para sortear um resultado.</p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => roll(selected)} className="z-btn-primary ctl-lg gap-2">
                {result ? <RefreshCw className="h-4 w-4 shrink-0" aria-hidden="true" /> : <Dices className="h-4 w-4 shrink-0" aria-hidden="true" />}
                {result ? 'Rerrolar' : 'Rolar'}
              </button>
              <button
                type="button"
                onClick={pin}
                disabled={!result?.entry}
                className="z-btn ctl-lg gap-2"
                title="Manda este resultado para o Resumo da sessão"
              >
                <Pin className="h-4 w-4 shrink-0" aria-hidden="true" />
                {pinnedKey ? 'Fixado' : 'Fixar no resumo'}
              </button>
            </div>

            <details className="border-t-2 border-z-rule pt-3">
              <summary className="cursor-pointer font-anton text-[14px] uppercase tracking-[0.06em] text-z-ink2">
                Ver as {selected.entries.length} linhas
              </summary>
              <ol className="mt-2 divide-y divide-z-rule border-y-2 border-z-rule">
                {selected.entries.map((e, i) => (
                  <li
                    key={`${e.min}-${i}`}
                    className={`flex gap-3 px-2 py-1.5 font-typewriter text-[14px] ${
                      result?.entry === e ? 'bg-z-surface text-z-paper' : 'text-z-ink2'
                    }`}
                  >
                    <span className="w-12 shrink-0 tabular-nums text-z-ink3">
                      {selected.dice === 'lista' ? i + 1 : e.min === e.max ? e.min : `${e.min}–${e.max}`}
                    </span>
                    <span>{e.text}</span>
                  </li>
                ))}
              </ol>
            </details>
          </div>
        ) : (
          <div className="border-[3px] border-dashed border-z-rule px-6 py-12 text-center">
            <p className="font-gothic text-[26px] leading-tight text-z-ink2">escolha uma tabela.</p>
            <p className="mt-2 font-typewriter text-[13px] text-z-ink3">Um toque na lista já rola o resultado.</p>
          </div>
        )}
      </div>

      {editing ? (
        <TableEditorModal
          table={editing === 'new' ? null : editing}
          onSave={saveTable}
          onClose={() => setEditing(null)}
        />
      ) : null}
    </section>
  );
};
