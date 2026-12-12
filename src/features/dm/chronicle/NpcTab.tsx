import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { stripAccents } from '../../../lib/text';
import type { NpcEntry } from '../../../types';
import { RichText } from '../../cards/RichText';
import { ChronicleEmpty, ChronicleHeader } from './ChronicleHeader';
import { RelationMap } from './RelationMap';

const Field: React.FC<{ label: string; value?: string }> = ({ label, value }) =>
  value ? (
    <p>
      <span className="text-z-ink3">{label}: </span>
      <RichText text={value} />
    </p>
  ) : null;

const List: React.FC<{ label: string; items: string[] }> = ({ label, items }) =>
  items.length > 0 ? (
    <div>
      <p className="text-z-ink3">{label}</p>
      <ul className="mt-1 list-disc space-y-1 pl-5">
        {items.map((item, idx) => (
          <li key={idx}>
            <RichText text={item} />
          </li>
        ))}
      </ul>
    </div>
  ) : null;

const NpcCard: React.FC<{ npc: NpcEntry }> = ({ npc }) => (
  <article className="z-panel flex flex-col gap-2 p-4 text-[14px] leading-relaxed text-z-paper">
    <header>
      <h3 className="z-title text-[22px] leading-tight text-z-paper">{npc.name}</h3>
      <p className="font-typewriter text-[13px] text-z-ink3">
        {[npc.role, npc.location].filter(Boolean).join(' · ')}
      </p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {npc.attitude && <span className="z-tag text-[13px]">{npc.attitude}</span>}
        {npc.status && <span className="z-tag--outline text-[13px]">{npc.status}</span>}
      </div>
    </header>

    <Field label="Com o grupo" value={npc.attitudeNote} />
    <Field label="Quer" value={npc.wants} />
    <Field label="Voz" value={npc.voice} />
    <List
      label="Relações"
      items={npc.relations.map((r) => (r.note ? `**${r.target}:** ${r.note}` : `**${r.target}**`))}
    />

    <details className="border-t-2 border-z-rule pt-2">
      <summary className="cursor-pointer py-1 font-anton uppercase tracking-[0.04em] text-z-app">
        Ficha completa
      </summary>
      <div className="mt-2 flex flex-col gap-3">
        {npc.description && (
          <p className="text-z-ink2">
            <RichText text={npc.description} />
          </p>
        )}
        <Field label="Sob pressão" value={npc.underPressure} />
        <Field label="Caso" value={npc.caseName} />
        <List label="Papel na história" items={npc.notes} />
        {npc.knows.length > 0 && (
          <div>
            <p className="text-z-ink3">O que sabe</p>
            <ul className="mt-1 space-y-2">
              {npc.knows.map((k, idx) => (
                <li key={idx}>
                  {k.subject && <strong className="font-medium">{k.subject}: </strong>}
                  <RichText text={k.says} />
                  {k.hides && (
                    <span className="mt-0.5 block border-l-[3px] border-l-z-app2 pl-2 text-z-ink2">
                      Esconde: <RichText text={k.hides} />
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
        <List label="Falas" items={npc.quotes} />
        {npc.secret && (
          <div className="border-l-[6px] border-l-z-app2 pl-3">
            <p className="font-anton uppercase tracking-[0.04em] text-z-app2">Contexto do Mestre</p>
            <p className="whitespace-pre-wrap">
              <RichText text={npc.secret.replace(/\[\[(?:[^\]|]+\|)?([^\]]+)\]\]/g, '$1')} />
            </p>
          </div>
        )}
        <List label="Estado persistente" items={npc.history} />
      </div>
    </details>
  </article>
);

export const NpcTab: React.FC<{ npcs: NpcEntry[]; onRefresh?: () => void }> = ({
  npcs,
  onRefresh,
}) => {
  const [query, setQuery] = useState('');
  const [view, setView] = useState<'cartoes' | 'relacoes'>('cartoes');
  const filtered = useMemo(() => {
    const q = stripAccents(query.trim().toLowerCase());
    if (!q) return npcs;
    return npcs.filter((n) =>
      stripAccents(
        [n.name, n.role, n.location, n.status, n.attitude, ...n.relations.map((r) => r.target)]
          .join(' ')
          .toLowerCase()
      ).includes(q)
    );
  }, [npcs, query]);

  return (
    <section aria-label="NPCs recorrentes" className="space-y-4">
      <ChronicleHeader title={`NPCs (${filtered.length})`} onRefresh={onRefresh}>
        <div role="group" aria-label="Visão dos NPCs" className="inline-flex gap-1">
          {(
            [
              ['cartoes', 'Cartões'],
              ['relacoes', 'Relações'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={view === id}
              onClick={() => setView(id)}
              className={`z-btn ctl-md ${view === id ? 'is-active' : ''}`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-z-ink3"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Buscar NPC por nome, local, papel ou atitude"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Nome, local, atitude…"
            className="z-input w-full py-1.5 pl-8 pr-2.5 text-[16px] sm:text-[13px]"
          />
        </div>
      </ChronicleHeader>

      {npcs.length === 0 ? (
        <ChronicleEmpty hint="Nenhum NPC ainda. Eles vêm das notas com tipo: npc do vault." />
      ) : view === 'relacoes' ? (
        <RelationMap npcs={filtered} />
      ) : (
        <div className="grid items-start gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {filtered.map((npc) => (
            <NpcCard key={npc.id} npc={npc} />
          ))}
        </div>
      )}
    </section>
  );
};
