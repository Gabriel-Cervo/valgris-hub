import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { BookOpen, Search, X } from 'lucide-react';
import { OP2_QUICK_RULES, type QuickRuleEntry } from '../lib/op2-quick-rules';
import { ATTRIBUTES, ESSENTIAL_CONDITIONS, SKILLS } from '../lib/op2-rules';
import { normalizeSearchText } from '../lib/text';
import { useEscapeKey } from '../lib/useEscapeKey';

export type QuickRulesFilter = 'all' | 'rules' | 'conditions' | 'skills';

export interface PlayerRuleSearchResult {
  rules: QuickRuleEntry[];
  conditions: (typeof ESSENTIAL_CONDITIONS)[number][];
  skills: (typeof SKILLS)[number][];
}

/** Filtra apenas regras públicas OP2 (zero dados do Mestre). */
export function filterPublicRules(
  query: string,
  filter: QuickRulesFilter = 'all'
): PlayerRuleSearchResult {
  const norm = normalizeSearchText(query);
  const tokens = norm ? norm.split(' ').filter(Boolean) : [];
  const matches = (haystack: string) => {
    if (tokens.length === 0) return true;
    const h = normalizeSearchText(haystack);
    return tokens.every((t) => h.includes(t));
  };

  const rules =
    filter === 'all' || filter === 'rules'
      ? OP2_QUICK_RULES.filter((entry) =>
          matches(
            [
              entry.title,
              entry.subtitle,
              entry.summary,
              ...entry.keywords,
              ...entry.rows.map((r) => `${r.label} ${r.value} ${r.note ?? ''}`),
            ].join(' ')
          )
        )
      : [];

  const conditions =
    filter === 'all' || filter === 'conditions'
      ? ESSENTIAL_CONDITIONS.filter((c) => matches(`${c.name} ${c.effect} ${c.category}`))
      : [];

  const skills =
    filter === 'all' || filter === 'skills'
      ? SKILLS.filter((s) =>
          matches(`${s.label} ${ATTRIBUTES[s.attribute].label} ${s.desc}`)
        )
      : [];

  return { rules, conditions, skills };
}

interface PlayerQuickRulesModalProps {
  open: boolean;
  onClose: () => void;
}

/** Cola rápida pública de regras OP2 para jogadores e mesa presencial (sem spoilers). */
export const PlayerQuickRulesModal: React.FC<PlayerQuickRulesModalProps> = ({ open, onClose }) => {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<QuickRulesFilter>('all');
  const inputRef = useRef<HTMLInputElement>(null);

  useEscapeKey(onClose, open);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setFilter('all');
    const raf = window.requestAnimationFrame(() => inputRef.current?.focus());
    return () => window.cancelAnimationFrame(raf);
  }, [open]);

  const results = useMemo(() => filterPublicRules(query, filter), [query, filter]);
  const totalCount = results.rules.length + results.conditions.length + results.skills.length;

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="player-quick-rules-title"
      className="no-print fixed inset-0 z-50 flex items-end justify-center bg-black/85 sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="z-panel z-panel--shadow flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b-[3px] border-z-rule px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <BookOpen className="h-5 w-5 shrink-0 text-z-app" aria-hidden="true" />
            <div className="min-w-0">
              <h2 id="player-quick-rules-title" className="z-title text-[26px] leading-none text-z-paper">
                regras rápidas op2
              </h2>
              <p className="mt-1 font-typewriter text-[13px] text-z-ink3">
                DTs, fases, condições, descanso e perícias à mão sem sair da ficha.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar regras rápidas"
            className="z-btn-ghost flex h-9 w-9 shrink-0 items-center justify-center p-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-3 border-b-[2px] border-z-rule bg-z-black px-4 py-3 sm:px-5">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-z-ink3"
              aria-hidden="true"
            />
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar DT, condição, pavor, descanso, perícia…"
              aria-label="Buscar regras rápidas OP2"
              className="z-input w-full py-2 pl-9 pr-3 text-[16px] sm:text-[14px]"
            />
          </div>
          <div role="group" aria-label="Filtrar regras" className="flex flex-wrap gap-1.5">
            {(
              [
                ['all', 'Tudo'],
                ['rules', 'Regras'],
                ['conditions', 'Condições'],
                ['skills', 'Perícias'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                aria-pressed={filter === id}
                onClick={() => setFilter(id)}
                className={`z-btn ctl-sm ${filter === id ? 'is-active' : ''}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-4 py-4 sm:px-5">
          {totalCount === 0 ? (
            <div className="border-[3px] border-dashed border-z-rule p-6 text-center">
              <p className="font-gothic text-[24px] text-z-ink2">nenhuma regra encontrada.</p>
              <p className="mt-1 font-typewriter text-[13px] text-z-ink3">
                Tente termos como &ldquo;DT&rdquo;, &ldquo;crítico&rdquo;, &ldquo;pavor&rdquo; ou &ldquo;vulnerável&rdquo;.
              </p>
            </div>
          ) : null}

          {results.conditions.length > 0 ? (
            <section aria-label="Condições essenciais" className="space-y-2">
              <h3 className="z-tag text-[14px]">Condições ({results.conditions.length})</h3>
              <ul className="divide-y-2 divide-z-rule border-y-2 border-z-rule">
                {results.conditions.map((cond) => (
                  <li key={cond.name} className="py-2.5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="font-anton text-[16px] uppercase text-z-paper">{cond.name}</span>
                      <span className="font-typewriter text-[13px] text-z-ink3">{cond.category}</span>
                    </div>
                    <p className="mt-0.5 font-typewriter text-[14px] leading-snug text-z-ink2">
                      {cond.effect}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {results.rules.length > 0 ? (
            <section aria-label="Guias rápidos OP2" className="space-y-3">
              <h3 className="z-tag z-tag--paper text-[14px]">Guias OP2 ({results.rules.length})</h3>
              {results.rules.map((entry) => (
                <details
                  key={entry.id}
                  open={query.trim().length > 0 || results.rules.length <= 2}
                  className="border-[2px] border-z-rule bg-z-black"
                >
                  <summary className="cursor-pointer list-none px-3.5 py-2.5 hover:bg-surface-hover">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="font-anton text-[16px] uppercase text-z-app">{entry.title}</span>
                      <span className="font-typewriter text-[13px] text-z-ink3">{entry.source}</span>
                    </div>
                    <p className="mt-0.5 font-typewriter text-[13px] text-z-ink2">{entry.subtitle}</p>
                  </summary>
                  <div className="space-y-2.5 border-t-[2px] border-z-rule px-3.5 py-3">
                    <p className="font-typewriter text-[14px] leading-relaxed text-z-paper">
                      {entry.summary}
                    </p>
                    <dl className="divide-y divide-z-rule border-y border-z-rule">
                      {entry.rows.map((row) => (
                        <div key={row.label} className="grid gap-1 py-2 sm:grid-cols-[180px_1fr]">
                          <dt className="font-anton text-[14px] uppercase text-z-paper">{row.label}</dt>
                          <dd className="font-typewriter text-[13px] text-z-ink2">
                            <span className="text-z-app">{row.value}</span>
                            {row.note ? ` · ${row.note}` : ''}
                          </dd>
                        </div>
                      ))}
                    </dl>
                    {entry.tip ? (
                      <p className="border-l-[3px] border-z-app pl-2.5 font-typewriter text-[13px] text-z-ink3">
                        {entry.tip}
                      </p>
                    ) : null}
                  </div>
                </details>
              ))}
            </section>
          ) : null}

          {results.skills.length > 0 ? (
            <section aria-label="Perícias" className="space-y-2">
              <h3 className="z-tag z-tag--outline text-[14px]">Perícias ({results.skills.length})</h3>
              <ul className="divide-y-2 divide-z-rule border-y-2 border-z-rule">
                {results.skills.map((skill) => (
                  <li key={skill.id} className="py-2">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-anton text-[15px] uppercase text-z-paper">{skill.label}</span>
                      <span className="font-typewriter text-[13px] text-z-app">
                        {ATTRIBUTES[skill.attribute].label}
                      </span>
                    </div>
                    <p className="mt-0.5 font-typewriter text-[13px] text-z-ink2">{skill.desc}</p>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      </div>
    </div>,
    document.body
  );
};
