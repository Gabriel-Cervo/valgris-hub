import React from 'react';
import type { TimelineEntry } from '../../../types';
import { RichText } from '../../cards/RichText';
import { ChronicleEmpty, ChronicleHeader } from './ChronicleHeader';

/** `2026-11-22` -> `22/11/2026`, sem passar por `Date` (fuso mudaria o dia). */
function formatDate(date: string): string {
  return date.split('-').reverse().join('/');
}

export const TimelineTab: React.FC<{ entries: TimelineEntry[]; onRefresh?: () => void }> = ({
  entries,
  onRefresh,
}) => (
  <section aria-label="Linha do tempo da campanha" className="space-y-4">
    <ChronicleHeader title={`Linha do Tempo (${entries.length})`} onRefresh={onRefresh} />

    {entries.length === 0 ? (
      <ChronicleEmpty hint="Nada na linha do tempo. Ela vem das notas com tipo: sessão ou tipo: evento do vault." />
    ) : (
      <ol className="ml-2 space-y-4 border-l-[3px] border-z-rule pl-5">
        {entries.map((entry) => (
          <li key={entry.id} className="relative">
            <span
              className={`absolute -left-[27px] top-5 h-3 w-3 border-2 border-z-paper ${
                entry.kind === 'sessao' ? 'bg-z-app' : 'bg-z-black'
              }`}
              aria-hidden="true"
            />
            <article className="z-panel p-4 text-[14px] leading-relaxed text-z-paper">
              <div className="flex flex-wrap items-center gap-2">
                <span className={entry.kind === 'sessao' ? 'z-tag text-[13px]' : 'z-tag--outline text-[13px]'}>
                  {entry.kind === 'sessao'
                    ? `Sessão${entry.session !== undefined ? ` ${entry.session}` : ''}`
                    : 'Evento'}
                </span>
                <span className="font-typewriter text-[13px] tabular-nums text-z-ink3">
                  {[entry.when, entry.date && formatDate(entry.date), entry.status]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </div>
              <h3 className="z-title mt-2 text-[22px] leading-tight text-z-paper">{entry.title}</h3>
              {entry.caseName && entry.caseName !== entry.title && (
                <p className="font-typewriter text-[13px] text-z-ink3">{entry.caseName}</p>
              )}
              {entry.summary && (
                <p className="mt-2 max-w-[75ch] whitespace-pre-line">
                  <RichText text={entry.summary} />
                </p>
              )}
              {entry.changes.length > 0 && (
                <ul className="mt-2 max-w-[75ch] list-disc space-y-1 pl-5 text-z-ink2">
                  {entry.changes.map((change, idx) => (
                    <li key={idx}>
                      <RichText text={change} />
                    </li>
                  ))}
                </ul>
              )}
              {entry.publicText && (
                <div className="mt-3 max-w-[75ch] border-l-[6px] border-l-z-app pl-3">
                  <p className="font-anton uppercase tracking-[0.04em] text-z-app">
                    Público · Na última sessão
                  </p>
                  <p className="whitespace-pre-line">
                    <RichText text={entry.publicText} />
                  </p>
                </div>
              )}
            </article>
          </li>
        ))}
      </ol>
    )}
  </section>
);
