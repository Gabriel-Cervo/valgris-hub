import { clamp } from '../../../lib/math';
import React, { useMemo, useState } from 'react';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { restoreAt, useUndoToast } from '../../../components/UndoToast';
import { allTables, findTable, TABLE_IDS } from '../../../lib/factory-tables';
import { rollTable } from '../../../lib/roll-tables';
import { appendLog, newId } from '../../../lib/session-log';
import type { DmClock, DmState } from '../../../types';
import { CountdownMarks } from '../CountdownMarks';
import type { UpdateDm } from './improv-types';

interface ClocksPanelProps {
  dm: DmState;
  onUpdateDm: UpdateDm;
}

const MAX_OPTIONS = [3, 4, 5, 6, 8, 10, 12];

/** Relógios privados do Mestre: contagens fora do combate, só no Escudo, nunca públicas. */
export const ClocksPanel: React.FC<ClocksPanelProps> = ({ dm, onUpdateDm }) => {
  const offerUndo = useUndoToast();
  const clocks = useMemo(() => dm.clocks ?? [], [dm.clocks]);
  const tables = useMemo(() => allTables(dm.tables), [dm.tables]);
  const [name, setName] = useState('');
  /** Último presságio sugerido por relógio (só nesta tela) */
  const [omenById, setOmenById] = useState<Record<string, string>>({});

  const setClock = (id: string, patch: Partial<DmClock>) =>
    onUpdateDm((prev) => ({
      ...prev,
      clocks: (prev.clocks ?? []).map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));

  const suggestOmen = (clock: DmClock, mark: number): string => {
    const own = clock.omens[mark - 1]?.trim();
    if (own) return own;
    const table = findTable(tables, TABLE_IDS.pressagios);
    return table ? rollTable(table).text : '';
  };

  const move = (clock: DmClock, next: number) => {
    const to = clamp(next, 0, clock.max);
    if (to === clock.current) return;
    let omen = '';
    if (to > clock.current && clock.omensOn) {
      omen = suggestOmen(clock, to);
      setOmenById((prev) => ({ ...prev, [clock.id]: omen }));
    } else if (to < clock.current) {
      setOmenById((prev) => ({ ...prev, [clock.id]: '' }));
    }
    onUpdateDm((prev) => {
      const list = (prev.clocks ?? []).map((c) => (c.id === clock.id ? { ...c, current: to } : c));
      const done = to === clock.max ? ' (completo)' : '';
      const extra = omen ? ` — presságio: ${omen}` : '';
      return appendLog(
        { ...prev, clocks: list },
        'relogio',
        `${clock.name}: ${clock.current}/${clock.max} → ${to}/${clock.max}${done}${extra}`
      );
    });
  };

  const add = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    onUpdateDm((prev) => ({
      ...prev,
      clocks: [
        ...(prev.clocks ?? []),
        { id: newId('relogio'), name: trimmed, current: 0, max: 6, omens: [], omensOn: true },
      ],
    }));
    setName('');
  };

  const remove = (clock: DmClock) => {
    const index = clocks.findIndex((c) => c.id === clock.id);
    onUpdateDm((prev) => ({ ...prev, clocks: (prev.clocks ?? []).filter((c) => c.id !== clock.id) }));
    offerUndo(
      <>
        <strong className="font-medium">{clock.name}</strong> foi apagado.
      </>,
      () => onUpdateDm((prev) => ({ ...prev, clocks: restoreAt(prev.clocks ?? [], index, clock) }))
    );
  };

  return (
    <section aria-label="Relógios do Mestre" className="space-y-6">
      <p className="max-w-3xl font-typewriter text-[13px] text-z-ink3">
        Contagens privadas fora do combate (ex.: “O pântano se espalha 0/6”). Só aparecem aqui e no Resumo da sessão; nenhum jogador vê.
      </p>

      {clocks.length === 0 ? (
        <div className="border-[3px] border-dashed border-z-rule px-6 py-10 text-center">
          <p className="font-gothic text-[26px] leading-tight text-z-ink2">nenhum relógio correndo.</p>
          <p className="mt-2 font-typewriter text-[13px] text-z-ink3">Crie um abaixo para acompanhar uma ameaça que cresce.</p>
        </div>
      ) : (
        <ul className="divide-y-[3px] divide-z-rule border-y-[3px] border-z-rule">
          {clocks.map((clock) => (
            <li key={clock.id} className="space-y-3 py-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <input
                  type="text"
                  aria-label={`Nome do relógio ${clock.name}`}
                  value={clock.name}
                  onChange={(e) => setClock(clock.id, { name: e.target.value })}
                  className="min-w-[180px] flex-1 border-b-2 border-z-rule bg-transparent font-anton text-[22px] uppercase leading-tight tracking-[0.03em] text-z-paper hover:border-z-paper focus:border-z-app focus:outline-none"
                />
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => move(clock, clock.current - 1)}
                    className="z-btn flex h-8 w-8 items-center justify-center p-0"
                    aria-label={`Recuar ${clock.name}`}
                  >
                    <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <span className="min-w-[52px] text-center font-anton text-[22px] leading-none tabular-nums text-z-app2">
                    {clock.current}/{clock.max}
                  </span>
                  <button
                    type="button"
                    onClick={() => move(clock, clock.current + 1)}
                    className="z-btn-primary flex h-8 w-8 items-center justify-center p-0"
                    aria-label={`Avançar ${clock.name}`}
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <select
                    aria-label={`Máximo de ${clock.name}`}
                    value={clock.max}
                    onChange={(e) => {
                      const max = Number(e.target.value);
                      setClock(clock.id, { max, current: Math.min(clock.current, max) });
                    }}
                    className="z-input h-8 px-2 text-[14px] tabular-nums"
                  >
                    {MAX_OPTIONS.map((m) => (
                      <option key={m} value={m}>
                        máx {m}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => remove(clock)}
                    className="z-btn-ghost flex h-8 w-8 items-center justify-center p-0 hover:text-z-app2"
                    aria-label={`Apagar ${clock.name}`}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <CountdownMarks
                current={clock.current}
                max={clock.max}
                onSet={(next) => move(clock, next)}
                label={`Marca de ${clock.name}:`}
              />

              {omenById[clock.id] ? (
                <p role="status" className="border-l-[6px] border-l-z-app2 bg-z-surface px-3 py-2 font-typewriter text-[15px] text-z-paper">
                  <span className="mr-2 font-anton text-[13px] uppercase tracking-[0.06em] text-z-app2">Presságio</span>
                  {omenById[clock.id]}
                </p>
              ) : null}

              <div className="flex flex-wrap items-center gap-4">
                <label className="flex items-center gap-2 font-typewriter text-[13px] text-z-ink2">
                  <input
                    type="checkbox"
                    checked={Boolean(clock.omensOn)}
                    onChange={(e) => setClock(clock.id, { omensOn: e.target.checked })}
                    className="h-4 w-4 accent-[var(--z-app)]"
                  />
                  Sugerir presságio a cada marca
                </label>
              </div>

              <details>
                <summary className="cursor-pointer font-anton text-[13px] uppercase tracking-[0.06em] text-z-ink2">
                  Presságios próprios por marca
                </summary>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {Array.from({ length: clock.max }).map((_, i) => (
                    <label key={i} className="block font-typewriter text-[13px] text-z-ink3">
                      Marca {i + 1}
                      <input
                        type="text"
                        value={clock.omens[i] ?? ''}
                        onChange={(e) => {
                          const omens = [...clock.omens];
                          while (omens.length < clock.max) omens.push('');
                          omens[i] = e.target.value;
                          setClock(clock.id, { omens });
                        }}
                        placeholder="Vazio = sorteia da tabela de presságios"
                        className="z-input mt-1 w-full px-2.5 py-1.5 text-[14px]"
                      />
                    </label>
                  ))}
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}

      <form
        className="flex flex-wrap items-end gap-2 border-t-[3px] border-z-rule pt-4"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <label className="block min-w-[220px] flex-1 font-typewriter text-[13px] text-z-ink2">
          Novo relógio
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="O pântano se espalha"
            className="z-input mt-1 w-full px-3 py-2 text-[15px]"
          />
        </label>
        <button type="submit" disabled={!name.trim()} className="z-btn ctl-md gap-1.5">
          <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
          Criar relógio
        </button>
      </form>
    </section>
  );
};
