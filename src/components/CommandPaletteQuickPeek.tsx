import React, { useEffect, useState } from 'react';
import { Dices, EyeOff } from 'lucide-react';
import { rollTable, type TableRollResult } from '../lib/roll-tables';
import { ELEMENTS } from '../lib/op2-rules';
import {
  CARD_TYPE_LABELS,
  CASTLE_STATUS_LABELS,
  ELEMENT_COLOR_CLASS,
  HEX_VISIBILITY_LABELS,
} from '../lib/command-palette';
import type { RollTable } from '../types';
import type { CommandPaletteItem } from '../lib/command-palette';

// ── Quick Peek Renderer ──────────────────────────────────────────────────────

const SecretBox: React.FC<{ label?: string; text: string }> = ({
  label = 'Segredo do Mestre',
  text,
}) => (
  <div className="border-[2px] border-dashed border-z-app2 bg-z-black px-3.5 py-2.5">
    <div className="mb-1 flex items-center gap-1.5 font-anton text-[14px] text-z-app2">
      <EyeOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </div>
    <p className="whitespace-pre-line text-[14px] leading-relaxed text-z-ink2">{text}</p>
  </div>
);

const QuickPeekSection: React.FC<{ title: string; children: React.ReactNode }> = ({
  title,
  children,
}) => (
  <section className="space-y-2">
    <h4 className="border-b-[2px] border-z-rule pb-1 font-anton text-[14px] text-z-app">
      {title}
    </h4>
    {children}
  </section>
);

const ImprovTablePeek: React.FC<{ table: RollTable }> = ({ table }) => {
  const [result, setResult] = useState<TableRollResult | null>(null);
  useEffect(() => setResult(null), [table.id]);
  return (
    <div className="space-y-3">
      <button type="button" onClick={() => setResult(rollTable(table))} className="z-btn-primary ctl-md gap-2">
        <Dices className="h-4 w-4 shrink-0" aria-hidden="true" />
        {result ? 'Rerrolar' : 'Rolar aqui'}
      </button>
      {result?.entry ? (
        <div role="status" className="border-l-[6px] border-z-app bg-z-black px-3.5 py-2.5">
          <span className="z-tag tabular-nums">{result.label}</span>
          <p className="mt-2 font-typewriter text-[16px] leading-snug text-z-paper">{result.text}</p>
        </div>
      ) : null}
      <ol className="divide-y divide-z-rule border-y-2 border-z-rule">
        {table.entries.map((e, i) => (
          <li key={`${e.min}-${i}`} className="flex gap-3 py-1.5 font-typewriter text-[13px] text-z-ink2">
            <span className="w-12 shrink-0 tabular-nums text-z-ink3">
              {table.dice === 'lista' ? i + 1 : e.min === e.max ? e.min : `${e.min}–${e.max}`}
            </span>
            <span>{e.text}</span>
          </li>
        ))}
      </ol>
    </div>
  );
};

export const QuickPeekContent: React.FC<{ item: CommandPaletteItem }> = ({ item }) => {
  const { payload } = item;

  switch (payload.kind) {
    case 'threat': {
      const t = payload.data;
      const elem = ELEMENTS[t.element];
      return (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-2">
            <div className="border border-line-subtle bg-void/80 px-3 py-2">
              <div className="font-ui text-[13px] text-ink-muted">PV</div>
              <div className="font-display text-[18px] font-semibold tabular-nums text-ink">{t.pv}</div>
            </div>
            <div className="border border-line-subtle bg-void/80 px-3 py-2">
              <div className="font-ui text-[13px] text-ink-muted">RD</div>
              <div className="font-display text-[18px] font-semibold tabular-nums text-ink">{t.rd || '0'}</div>
            </div>
            <div className="border border-line-subtle bg-void/80 px-3 py-2">
              <div className="font-ui text-[13px] text-ink-muted">Elemento</div>
              <div className={`font-ui text-[14px] font-semibold ${ELEMENT_COLOR_CLASS[t.element]}`}>
                {elem?.label ?? t.element}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-x-5 gap-y-1.5 border border-line-subtle bg-surface/80 px-3 py-2 text-[13px] tabular-nums">
            <span>
              <strong className="font-semibold text-ink">FÍS</strong>{' '}
              <span className="text-ink-secondary">{t.attributes.fisico}</span>
            </span>
            <span>
              <strong className="font-semibold text-ink">MEN</strong>{' '}
              <span className="text-ink-secondary">{t.attributes.mente}</span>
            </span>
            <span>
              <strong className="font-semibold text-ink">EMO</strong>{' '}
              <span className="text-ink-secondary">{t.attributes.emocao}</span>
            </span>
            {t.presence ? (
              <span className="text-valgris-bright">
                <strong className="font-semibold">Presença:</strong> {t.presence}
              </span>
            ) : null}
          </div>

          {t.skillsText ? (
            <p className="text-[14px] leading-relaxed text-ink-secondary">
              <strong className="font-semibold text-ink">Perícias:</strong> {t.skillsText}
            </p>
          ) : null}

          {t.immunities && t.immunities !== '—' ? (
            <p className="text-[13px] text-ink-secondary">
              <strong className="font-semibold text-ink">Imunidades:</strong> {t.immunities}
            </p>
          ) : null}
          {t.oppression ? (
            <p className="text-[13px] text-brass">
              <strong className="font-semibold">Opressão:</strong> {t.oppression}
            </p>
          ) : null}

          {t.attacks.length > 0 ? (
            <QuickPeekSection title="Ataques">
              <ul className="space-y-2">
                {t.attacks.map((atk, idx) => (
                  <li
                    key={`${atk.name}-${idx}`}
                    className="border border-line-subtle bg-void/70 px-3 py-2"
                  >
                    <div className="font-ui text-[14px] font-semibold text-ink">{atk.name}</div>
                    <p className="mt-0.5 text-[14px] leading-snug text-ink-secondary">{atk.desc}</p>
                  </li>
                ))}
              </ul>
            </QuickPeekSection>
          ) : null}

          {t.abilities.length > 0 ? (
            <QuickPeekSection title="Habilidades">
              <ul className="space-y-1.5">
                {t.abilities.map((ab, idx) => (
                  <li key={`${ab.name}-${idx}`} className="text-[14px] leading-relaxed text-ink-secondary">
                    <strong className="font-semibold text-ink">{ab.name}:</strong> {ab.desc}
                  </li>
                ))}
              </ul>
            </QuickPeekSection>
          ) : null}

          {t.anchors.length > 0 ? (
            <QuickPeekSection title="Âncoras & Enigma">
              <ul className="space-y-1.5">
                {t.anchors.map((anc, idx) => (
                  <li key={`${anc.name}-${idx}`} className="text-[14px] leading-relaxed text-ink-secondary">
                    <strong className="font-semibold text-brass">{anc.name}:</strong> {anc.desc}
                  </li>
                ))}
              </ul>
            </QuickPeekSection>
          ) : null}

          {t.dmNotes ? <SecretBox label="Notas do Mestre" text={t.dmNotes} /> : null}
        </div>
      );
    }

    case 'poi': {
      const p = payload.data;
      return (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-[13px]">
            <span className="border border-line bg-void px-2.5 py-0.5 font-ui font-medium text-ink">
              Estado: {p.state || '—'}
            </span>
            {p.skills ? (
              <span className="border border-line-subtle bg-void/70 px-2.5 py-0.5 text-ink-secondary">
                Perícias: {p.skills}
              </span>
            ) : null}
          </div>

          {p.description ? (
            <p className="text-[14px] leading-relaxed text-ink-secondary">{p.description}</p>
          ) : null}

          {p.solutionPiece ? (
            <div className="border border-line bg-surface/80 px-3 py-2 text-[14px]">
              <strong className="font-semibold text-ink">Peça da solução:</strong>{' '}
              <span className="text-ink-secondary">{p.solutionPiece}</span>
            </div>
          ) : null}

          {p.information.length > 0 ? (
            <QuickPeekSection title={`Pistas (${p.information.length})`}>
              <ul className="space-y-2">
                {p.information.map((info, idx) => (
                  <li
                    key={`${info.name}-${idx}`}
                    className="border border-line-subtle bg-void/70 px-3 py-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-ui text-[13px] font-semibold tabular-nums text-ink">
                        {info.name}
                      </span>
                      <span
                        className={`font-ui text-[13px] ${
                          info.revealed ? 'text-[#4E9F6E]' : 'text-ink-muted'
                        }`}
                      >
                        {info.revealed ? 'Revelada' : 'Oculta'}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[14px] leading-snug text-ink-secondary">{info.desc}</p>
                  </li>
                ))}
              </ul>
            </QuickPeekSection>
          ) : null}

          {p.challenges.length > 0 ? (
            <QuickPeekSection title="Desafios">
              <ul className="space-y-1.5">
                {p.challenges.map((ch, idx) => (
                  <li key={`${ch.name}-${idx}`} className="text-[14px] leading-relaxed text-ink-secondary">
                    <strong className="font-semibold text-ink">{ch.name}:</strong> {ch.desc}
                  </li>
                ))}
              </ul>
            </QuickPeekSection>
          ) : null}

          {p.resources.length > 0 ? (
            <QuickPeekSection title="Recursos">
              <ul className="space-y-1.5">
                {p.resources.map((res, idx) => (
                  <li key={`${res.name}-${idx}`} className="text-[14px] leading-relaxed text-ink-secondary">
                    <strong className="font-semibold text-ink">{res.name}</strong>{' '}
                    <span className="text-[13px] text-ink-muted">
                      ({res.taken ? 'pego' : 'disponível'})
                    </span>
                    : {res.desc}
                  </li>
                ))}
              </ul>
            </QuickPeekSection>
          ) : null}

          {p.context ? <SecretBox label="Contexto do Mestre" text={p.context} /> : null}
        </div>
      );
    }

    case 'card': {
      const c = payload.data;
      const elem = ELEMENTS[c.elemento];
      const isPdCost = Boolean(c.custo && /pd/i.test(c.custo));
      const isDmOnly = c.visibility === 'dm_only' || Boolean(c.hidden);

      return (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-[13px]">
            <span className="border border-line bg-void px-2.5 py-0.5 font-ui font-medium text-ink">
              {CARD_TYPE_LABELS[c.tipo] ?? c.tipo}
            </span>
            <span
              className={`border border-line-subtle bg-void/70 px-2.5 py-0.5 font-ui font-medium ${ELEMENT_COLOR_CLASS[c.elemento]}`}
            >
              {elem?.label ?? c.elemento}
            </span>
            {c.custo ? (
              <span
                className={`border border-line-subtle bg-void/70 px-2.5 py-0.5 font-ui font-semibold tabular-nums ${
                  isPdCost ? 'text-valgris-bright' : 'text-ink'
                }`}
              >
                {c.custo}
              </span>
            ) : null}
            {typeof c.cargas === 'number' ? (
              <span className="border border-line-subtle bg-void/70 px-2.5 py-0.5 font-ui tabular-nums text-ink-secondary">
                Cargas: {Math.max(0, c.cargas - (c.cargasUsadas ?? 0))}/{c.cargas}
              </span>
            ) : c.cargas === 'unico' ? (
              <span className="border border-line-subtle bg-void/70 px-2.5 py-0.5 font-ui text-ink-secondary">
                Uso único
              </span>
            ) : null}
            {isDmOnly ? (
              <span className="border border-brass-line bg-brass-wash px-2.5 py-0.5 font-ui font-semibold text-brass">
                Só DM
              </span>
            ) : null}
          </div>

          {payload.ownerName ? (
            <p className="text-[13px] text-ink-muted">
              Portador: <strong className="font-semibold text-ink">{payload.ownerName}</strong>
            </p>
          ) : null}

          {c.subtitulo ? (
            <p className="font-ui text-[14px] font-medium text-ink-muted">{c.subtitulo}</p>
          ) : null}

          {c.circulo || c.execucao || c.alcance || c.duracao || c.dt ? (
            <div className="grid grid-cols-2 gap-2 border border-line-subtle bg-void/70 px-3 py-2.5 text-[13px] tabular-nums">
              {c.circulo ? (
                <div>
                  <span className="text-ink-muted">Círculo: </span>
                  <span className="font-medium text-ink">{c.circulo}</span>
                </div>
              ) : null}
              {c.dt ? (
                <div>
                  <span className="text-ink-muted">DT: </span>
                  <span className="font-medium text-ink">{c.dt}</span>
                </div>
              ) : null}
              {c.execucao ? (
                <div>
                  <span className="text-ink-muted">Execução: </span>
                  <span className="font-medium text-ink">{c.execucao}</span>
                </div>
              ) : null}
              {c.alcance ? (
                <div>
                  <span className="text-ink-muted">Alcance: </span>
                  <span className="font-medium text-ink">{c.alcance}</span>
                </div>
              ) : null}
              {c.duracao ? (
                <div className="col-span-2">
                  <span className="text-ink-muted">Duração: </span>
                  <span className="font-medium text-ink">{c.duracao}</span>
                </div>
              ) : null}
            </div>
          ) : null}

          <QuickPeekSection title="Efeito">
            <p className="whitespace-pre-line text-[14px] leading-relaxed text-ink-secondary">
              {c.efeito}
            </p>
          </QuickPeekSection>

          {c.beneficio ? (
            <QuickPeekSection title="Benefício na Base">
              <p className="text-[14px] leading-relaxed text-ink-secondary">{c.beneficio}</p>
            </QuickPeekSection>
          ) : null}

          {c.preparo ? (
            <QuickPeekSection title="Vantagem de Preparo">
              <p className="text-[14px] leading-relaxed text-ink-secondary">{c.preparo}</p>
            </QuickPeekSection>
          ) : null}

          {c.flavor ? (
            <p className="border-l-2 border-z-rule pl-3 font-typewriter text-[14px] italic leading-relaxed text-z-ink3">
              {c.flavor}
            </p>
          ) : null}
        </div>
      );
    }

    case 'hex': {
      const h = payload.data;
      return (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-[13px] tabular-nums">
            <span className="border border-line bg-void px-2.5 py-0.5 font-ui font-medium text-ink">
              Hex ({h.q}, {h.r})
            </span>
            <span className="border border-line-subtle bg-void/70 px-2.5 py-0.5 font-ui text-ink-secondary">
              Visibilidade: {HEX_VISIBILITY_LABELS[h.visibility]}
            </span>
            <span className="border border-line-subtle bg-void/70 px-2.5 py-0.5 font-ui text-ink-secondary">
              Altitude: {h.elevationMeters} m
            </span>
          </div>

          {h.title ? (
            <QuickPeekSection title="Local (Populado)">
              <p className="font-ui text-[14px] font-semibold text-ink">{h.title}</p>
              {h.description ? (
                <p className="text-[14px] leading-relaxed text-ink-secondary">{h.description}</p>
              ) : null}
            </QuickPeekSection>
          ) : null}

          {h.rumorTitle || h.rumorDescription ? (
            <QuickPeekSection title="Boato Conhecido">
              {h.rumorTitle ? (
                <p className="font-ui text-[14px] font-semibold text-ink">{h.rumorTitle}</p>
              ) : null}
              {h.rumorDescription ? (
                <p className="text-[14px] leading-relaxed text-ink-secondary">
                  {h.rumorDescription}
                </p>
              ) : null}
            </QuickPeekSection>
          ) : null}

          {h.secretNotes ? (
            <SecretBox label="Notas Secretas do Hex" text={h.secretNotes} />
          ) : (
            <p className="text-[13px] text-ink-muted">Sem notas secretas registradas para este hex.</p>
          )}
        </div>
      );
    }

    case 'castle': {
      const n = payload.data;
      return (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-[13px]">
            <span
              className={`border px-2.5 py-0.5 font-ui font-semibold ${
                n.status === 'active'
                  ? 'border-[#4E9F6E]/50 bg-[#4E9F6E]/15 text-[#4E9F6E]'
                  : n.status === 'available' || n.status === 'building'
                    ? 'border-valgris-line bg-valgris-wash text-valgris-bright'
                    : 'border-brass-line bg-brass-wash text-brass'
              }`}
            >
              {CASTLE_STATUS_LABELS[n.status]}
            </span>
            <span className="border border-line-subtle bg-void/70 px-2.5 py-0.5 font-ui text-ink-secondary">
              Ramo: {n.branch}
            </span>
            {n.costText ? (
              <span className="border border-line-subtle bg-void/70 px-2.5 py-0.5 font-ui tabular-nums text-brass">
                {n.costText}
              </span>
            ) : null}
          </div>

          {n.resident ? (
            <p className="text-[14px] text-ink-secondary">
              <strong className="font-semibold text-ink">Residente:</strong> {n.resident}
            </p>
          ) : null}

          {n.description ? (
            <p className="text-[14px] leading-relaxed text-ink-secondary">{n.description}</p>
          ) : null}

          {n.benefit ? (
            <QuickPeekSection title="Benefício Permanente">
              <p className="text-[14px] leading-relaxed text-ink-secondary">{n.benefit}</p>
            </QuickPeekSection>
          ) : null}

          {n.prepAdvantage ? (
            <QuickPeekSection title="Vantagem de Preparação (1×/jornada)">
              <p className="text-[14px] leading-relaxed text-valgris-bright">{n.prepAdvantage}</p>
            </QuickPeekSection>
          ) : null}

          {n.secretNotes ? <SecretBox label="Segredos da Ala" text={n.secretNotes} /> : null}
        </div>
      );
    }

    case 'sheet': {
      const s = payload.data;
      return (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-2 tabular-nums">
            <div className="border border-line-subtle bg-void/80 px-3 py-2">
              <div className="font-ui text-[13px] text-ink-muted">PV</div>
              <div
                className={`font-display text-[18px] font-semibold ${
                  s.pv.current === 0 ? 'text-crimson-text' : 'text-ink'
                }`}
              >
                {s.pv.current}/{s.pv.max}
              </div>
            </div>
            <div className="border border-line-subtle bg-void/80 px-3 py-2">
              <div className="font-ui text-[13px] text-ink-muted">PD</div>
              <div className="font-display text-[18px] font-semibold text-valgris-bright">
                {s.pd.current}/{s.pd.max}
              </div>
            </div>
            <div className="border border-line-subtle bg-void/80 px-3 py-2">
              <div className="font-ui text-[13px] text-ink-muted">PA</div>
              <div className="font-display text-[18px] font-semibold text-ink">
                {s.pa.current}/{s.pa.max}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-x-5 gap-y-1.5 border border-line-subtle bg-surface/80 px-3 py-2 text-[13px] tabular-nums">
            <span>
              <strong className="font-semibold text-ink">FÍS</strong>{' '}
              <span className="text-ink-secondary">{s.attributes.fisico}</span>
            </span>
            <span>
              <strong className="font-semibold text-ink">MEN</strong>{' '}
              <span className="text-ink-secondary">{s.attributes.mente}</span>
            </span>
            <span>
              <strong className="font-semibold text-ink">EMO</strong>{' '}
              <span className="text-ink-secondary">{s.attributes.emocao}</span>
            </span>
            {s.dreadDie ? (
              <span className="font-semibold text-crimson-text">Pavor: {s.dreadDie}</span>
            ) : null}
          </div>

          {s.conditions.length > 0 || s.lesions.length > 0 || s.traumas.length > 0 ? (
            <QuickPeekSection title="Condições, Lesões & Traumas">
              <ul className="space-y-1.5">
                {[...s.conditions, ...s.lesions, ...s.traumas].map((entry) => (
                  <li key={entry.id} className="text-[14px] leading-snug text-ink-secondary">
                    <strong className="font-semibold text-crimson-text">{entry.name}:</strong>{' '}
                    {entry.effect}
                  </li>
                ))}
              </ul>
            </QuickPeekSection>
          ) : null}

          {s.attacks.length > 0 ? (
            <QuickPeekSection title="Ataques">
              <ul className="space-y-1.5">
                {s.attacks.map((atk) => (
                  <li key={atk.id} className="text-[14px] leading-snug text-ink-secondary">
                    <strong className="font-semibold text-ink">{atk.name}</strong>{' '}
                    <span className="font-ui text-[13px] text-ink-muted">
                      ({atk.damageFormula})
                    </span>
                    {atk.desc ? ` — ${atk.desc}` : ''}
                  </li>
                ))}
              </ul>
            </QuickPeekSection>
          ) : null}

          {s.dmNotes ? <SecretBox label="Notas do DM sobre o PJ" text={s.dmNotes} /> : null}
          {s.secretNotes ? <SecretBox label="Segredo do PJ" text={s.secretNotes} /> : null}
        </div>
      );
    }

    case 'improv': {
      const { table, tool } = payload.data;
      if (!table) {
        return (
          <p className="font-typewriter text-[14px] leading-relaxed text-z-ink2">
            {tool === 'relogios'
              ? 'Contagens privadas do Mestre, com presságio sugerido a cada marca. Enter abre no Improviso.'
              : 'Enter abre esta ferramenta no Improviso.'}
          </p>
        );
      }
      return <ImprovTablePeek table={table} />;
    }

    case 'rule': {
      const r = payload.data;
      return (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-[13px]">
            <span
              className={`border px-2.5 py-0.5 font-ui font-semibold ${
                r.source === 'Homebrew'
                  ? 'border-brass-line bg-brass-wash text-brass'
                  : 'border-line bg-void text-ink'
              }`}
            >
              {r.source}
            </span>
          </div>

          <p className="text-[14px] leading-relaxed text-ink-secondary">{r.summary}</p>

          <dl className="divide-y divide-line-subtle border border-line-subtle bg-void/70">
            {r.rows.map((row) => (
              <div key={row.label} className="px-3.5 py-2.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <dt className="font-ui text-[14px] font-semibold text-ink">{row.label}</dt>
                  <dd className="font-ui text-[13px] font-semibold tabular-nums text-valgris-bright">
                    {row.value}
                  </dd>
                </div>
                {row.note ? (
                  <p className="mt-1 text-[13px] leading-relaxed text-ink-secondary">{row.note}</p>
                ) : null}
              </div>
            ))}
          </dl>

          {r.tip ? (
            <p className="border-l-2 border-brass-line pl-3 text-[13px] leading-relaxed text-ink-muted">
              {r.tip}
            </p>
          ) : null}
        </div>
      );
    }
  }
};
