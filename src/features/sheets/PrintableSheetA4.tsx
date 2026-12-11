import React, { useEffect, useMemo } from 'react';
import { Printer, X } from 'lucide-react';
import { ATTRIBUTES, DIE_SIDES, ELEMENTS, SKILLS } from '../../lib/op2-rules';
import type { AttributeKey, CardData, CharacterSheet, DieStep } from '../../types';
import { DieSeal } from './DieSeal';
import { InlineMarkdown } from './InlineMarkdown';
import { getCardMaxCharges, profileAccent, toRoman } from './sheet-utils';

interface PrintableSheetA4Props {
  sheet: CharacterSheet;
  personalCards: CardData[];
  ritualCards: CardData[];
  partyCards: CardData[];
}

interface PrintableSkillRow {
  key: string;
  label: string;
  die: DieStep;
}

const DREAD_STEPS: DieStep[] = ['d6', 'd8', 'd10', 'd12'];

/**
 * Folha A4 paisagem Zine do Fim (297mm × 210mm, fundo #0b0b0b, 3 colunas).
 * Campos preenchíveis à mão usam apenas linha sublinhada ou quadrados vazados (zero caixas brancas).
 * NUNCA inclui `dmNotes` nem `secretNotes` para evitar vazamento na mesa física.
 */
export const PrintableSheetA4: React.FC<PrintableSheetA4Props> = ({
  sheet,
  personalCards,
  ritualCards,
  partyCards,
}) => {
  const accent = profileAccent(sheet.profile);

  const sortedSkills = useMemo<PrintableSkillRow[]>(() => {
    const rows: PrintableSkillRow[] = SKILLS.map((def) => ({
      key: def.id,
      label: def.label,
      die: sheet.skills[def.id],
    }));
    sheet.aptitudes.forEach((apt, idx) => {
      rows.push({
        key: `apt:${apt.name}:${idx}`,
        label: apt.name,
        die: apt.die,
      });
    });
    sheet.crafts.forEach((crf, idx) => {
      rows.push({
        key: `crf:${crf.name}:${idx}`,
        label: crf.name,
        die: crf.die,
      });
    });
    rows.sort((a, b) => {
      const diff = DIE_SIDES[b.die] - DIE_SIDES[a.die];
      if (diff !== 0) return diff;
      return a.label.localeCompare(b.label, 'pt-BR');
    });
    return rows;
  }, [sheet.skills, sheet.aptitudes, sheet.crafts]);

  const skillRowsPerCol = Math.ceil(sortedSkills.length / 2);
  const alforgeCards = [...personalCards, ...partyCards].slice(0, 6);
  const nameFontSize = sheet.name.length > 14 ? '54px' : sheet.name.length > 9 ? '72px' : '92px';
  const pvCount = Math.max(0, Math.min(20, sheet.pv.max));
  const pdCount = Math.max(0, Math.min(20, sheet.pd.max));
  const paCount = Math.max(0, Math.min(10, sheet.pa.max));

  return (
    <div className="a4-preview-wrapper">
      <div className="a4-scale-box">
        <article
          className="a4-sheet-zine"
          style={{
            display: 'flex',
            flexDirection: 'column',
            padding: '22px 24px 12px',
            fontFamily: 'var(--font-typewriter)',
          }}
        >
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '296px 330px 1fr',
              gap: '24px',
              flex: 1,
              minHeight: 0,
            }}
          >
          {/* ── COLUNA 1: Identidade (bloco inclinado na cor da atribuição + retrato halftone) ── */}
          <div style={{ position: 'relative', minWidth: 0 }}>
            <div
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: '-48px',
                top: '-48px',
                width: '340px',
                height: '625px',
                backgroundColor: accent,
                transform: 'rotate(-3deg)',
              }}
            />

            {/* Retrato halftone inclinado + fita adesiva */}
            <div
              style={{
                position: 'relative',
                margin: '12px 0 0 12px',
                width: '222px',
                height: '260px',
                border: '5px solid #0b0b0b',
                backgroundColor: '#1b1b1b',
                overflow: 'hidden',
                transform: 'rotate(-4deg)',
                boxShadow: '6px 6px 0 #0b0b0b',
              }}
            >
              {sheet.avatarUrl ? (
                <img
                  src={sheet.avatarUrl}
                  alt={`Retrato de ${sheet.name}`}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    objectPosition: 'top',
                    filter: 'grayscale(1) contrast(1.35)',
                  }}
                />
              ) : (
                <div
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background:
                      'radial-gradient(ellipse 45% 38% at 50% 38%, #cfcfcf 0%, #8a8a8a 45%, transparent 70%), radial-gradient(ellipse 70% 40% at 50% 100%, #9a9a9a 0%, #3a3a3a 60%, transparent 75%), #1b1b1b',
                    filter: 'contrast(1.4) grayscale(1)',
                  }}
                />
              )}
              <div
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  inset: 0,
                  backgroundImage: 'radial-gradient(#0b0b0b 1.1px, transparent 1.3px)',
                  backgroundSize: '5px 5px',
                  opacity: 0.5,
                }}
              />
            </div>

            <div
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: '146px',
                top: '2px',
                width: '74px',
                height: '20px',
                backgroundColor: 'rgba(242, 242, 242, 0.78)',
                transform: 'rotate(14deg)',
              }}
            />

            {/* Nome, atribuição, vocação, nível e linha de jogador */}
            <div style={{ position: 'relative', marginTop: '16px', paddingRight: '10px' }}>
              <h1
                style={{
                  margin: 0,
                  fontFamily: 'var(--font-gothic)',
                  fontSize: nameFontSize,
                  fontWeight: 700,
                  lineHeight: 0.88,
                  color: '#0b0b0b',
                  wordBreak: 'break-word',
                }}
              >
                {sheet.name}
              </h1>
              {sheet.alias ? (
                <div
                  style={{
                    fontFamily: 'var(--font-anton)',
                    fontSize: '15px',
                    textTransform: 'uppercase',
                    color: '#0b0b0b',
                    marginTop: '4px',
                    opacity: 0.85,
                  }}
                >
                  “{sheet.alias}”
                </div>
              ) : null}
              <div
                style={{
                  fontFamily: 'var(--font-anton)',
                  fontSize: '17px',
                  textTransform: 'uppercase',
                  color: '#0b0b0b',
                  marginTop: '6px',
                  lineHeight: 1.2,
                }}
              >
                {sheet.profile} · {sheet.vocation} · nível {toRoman(sheet.level)}
              </div>
              <div
                style={{
                  fontFamily: 'var(--font-typewriter)',
                  fontSize: '12px',
                  color: '#0b0b0b',
                  marginTop: '10px',
                }}
              >
                jogador
              </div>
              <div
                style={{
                  minHeight: '22px',
                  width: '246px',
                  borderBottom: '2px solid #0b0b0b',
                  fontFamily: 'var(--font-typewriter)',
                  fontSize: '14px',
                  color: '#0b0b0b',
                  paddingTop: '2px',
                }}
              >
                {sheet.playerName ?? ''}
              </div>
            </div>
          </div>

          {/* ── COLUNA 2: Atributos · Vida · Determinação · Ataques · Pavor · Alforge ── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '9px', minWidth: 0 }}>
            {/* Atributos com dados poligonais */}
            <div>
              {(['fisico', 'mente', 'emocao'] as AttributeKey[]).map((key) => {
                const isNeutral = key === 'mente';
                const colColor = isNeutral ? '#f2f2f2' : accent;
                return (
                  <div
                    key={key}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '2px 0',
                      borderBottom: '3px solid #2b2b2b',
                    }}
                  >
                    <DieSeal step={sheet.attributes[key]} size={42} fillColor={colColor} />
                    <span
                      style={{
                        fontFamily: 'var(--font-anton)',
                        fontSize: '26px',
                        lineHeight: 1,
                        textTransform: 'uppercase',
                        color: colColor,
                      }}
                    >
                      {ATTRIBUTES[key].label}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Vida (PV) — quadrados vazados */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                <span
                  style={{
                    display: 'inline-block',
                    padding: '2px 9px',
                    backgroundColor: accent,
                    color: '#0b0b0b',
                    fontFamily: 'var(--font-anton)',
                    fontSize: '15px',
                    textTransform: 'uppercase',
                    transform: 'rotate(-2deg)',
                    lineHeight: 1.2,
                  }}
                >
                  vida · risque ao sangrar
                </span>
                <span
                  style={{
                    fontFamily: 'var(--font-anton)',
                    fontSize: '24px',
                    color: accent,
                    lineHeight: 1,
                  }}
                >
                  __
                  <span style={{ fontSize: '14px', color: '#8a8a8a' }}>/{sheet.pv.max}</span>
                </span>
              </div>
              <div style={{ marginTop: '6px', display: 'flex', flexWrap: 'wrap', gap: '3px' }}>
                {Array.from({ length: pvCount }).map((_, idx) => (
                  <span
                    key={idx}
                    style={{
                      display: 'inline-block',
                      width: '15px',
                      height: '24px',
                      backgroundColor: 'transparent',
                      border: `2px solid ${accent}`,
                    }}
                  />
                ))}
              </div>
            </div>

            {/* Determinação (PD) — quadrados vazados */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                <span
                  style={{
                    display: 'inline-block',
                    padding: '2px 9px',
                    backgroundColor: '#f2f2f2',
                    color: '#0b0b0b',
                    fontFamily: 'var(--font-anton)',
                    fontSize: '15px',
                    textTransform: 'uppercase',
                    transform: 'rotate(1.5deg)',
                    lineHeight: 1.2,
                  }}
                >
                  determinação
                </span>
                <span
                  style={{
                    fontFamily: 'var(--font-anton)',
                    fontSize: '24px',
                    color: '#f2f2f2',
                    lineHeight: 1,
                  }}
                >
                  __
                  <span style={{ fontSize: '14px', color: '#8a8a8a' }}>/{sheet.pd.max}</span>
                </span>
              </div>
              <div style={{ marginTop: '6px', display: 'flex', flexWrap: 'wrap', gap: '3px' }}>
                {Array.from({ length: pdCount }).map((_, idx) => (
                  <span
                    key={idx}
                    style={{
                      display: 'inline-block',
                      width: '15px',
                      height: '24px',
                      backgroundColor: 'transparent',
                      border: `2px solid ${accent}`,
                    }}
                  />
                ))}
              </div>
            </div>

            {/* PA se o personagem tiver */}
            {paCount > 0 ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span
                  style={{
                    fontFamily: 'var(--font-anton)',
                    fontSize: '14px',
                    textTransform: 'uppercase',
                    color: '#f2f2f2',
                  }}
                >
                  pa
                </span>
                <div style={{ display: 'flex', gap: '3px' }}>
                  {Array.from({ length: paCount }).map((_, idx) => (
                    <span
                      key={idx}
                      style={{
                        display: 'inline-block',
                        width: '14px',
                        height: '14px',
                        backgroundColor: 'transparent',
                        border: '2px solid #f2f2f2',
                      }}
                    />
                  ))}
                </div>
              </div>
            ) : null}

            {/* Ataques + Pavor/DT */}
            <div style={{ borderTop: '3px solid #2b2b2b', paddingTop: '5px' }}>
              {sheet.attacks.slice(0, 3).map((atk) => (
                <div key={atk.id} style={{ marginTop: '4px', lineHeight: 1.25 }}>
                  <span
                    style={{
                      fontFamily: 'var(--font-anton)',
                      fontSize: '16px',
                      textTransform: 'uppercase',
                      color: accent,
                    }}
                  >
                    {atk.name}
                  </span>{' '}
                  <span
                    style={{
                      fontSize: '10.5px',
                      color: '#bdbdbd',
                      display: '-webkit-box',
                      WebkitLineClamp: 3,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }}
                  >
                    {atk.damageFormula ? `${atk.damageFormula} · ` : ''}
                    <InlineMarkdown text={atk.desc} variant="screen" />
                  </span>
                </div>
              ))}

              <div style={{ marginTop: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span
                  style={{
                    fontFamily: 'var(--font-anton)',
                    fontSize: '15px',
                    textTransform: 'uppercase',
                    color: '#f2f2f2',
                  }}
                >
                  pavor
                </span>
                {DREAD_STEPS.map((step) => (
                  <span
                    key={step}
                    style={{
                      fontSize: '12px',
                      color: '#f2f2f2',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '3px',
                    }}
                  >
                    <span
                      style={{
                        width: '12px',
                        height: '12px',
                        border: `2px solid ${accent}`,
                        display: 'inline-block',
                      }}
                    />
                    {step}
                  </span>
                ))}
                <span
                  style={{
                    fontFamily: 'var(--font-anton)',
                    fontSize: '15px',
                    textTransform: 'uppercase',
                    color: '#f2f2f2',
                    marginLeft: '4px',
                  }}
                >
                  dt
                </span>
                <span
                  style={{
                    width: '36px',
                    height: '16px',
                    borderBottom: '2px solid #9a9a9a',
                    display: 'inline-block',
                  }}
                />
              </div>
            </div>

            {/* Alforge (pratas, bálsamos, itens com caixinhas de carga vazadas) */}
            <div style={{ borderTop: '3px solid #2b2b2b', paddingTop: '7px' }}>
              <span
                style={{
                  display: 'inline-block',
                  padding: '2px 9px',
                  backgroundColor: accent,
                  color: '#0b0b0b',
                  fontFamily: 'var(--font-anton)',
                  fontSize: '15px',
                  textTransform: 'uppercase',
                  transform: 'rotate(-1.5deg)',
                  lineHeight: 1.2,
                }}
              >
                alforge
              </span>
              <div
                style={{
                  fontSize: '12px',
                  color: '#bdbdbd',
                  marginTop: '6px',
                  display: 'flex',
                  gap: '8px',
                  alignItems: 'center',
                }}
              >
                <span>pratas</span>
                <span
                  style={{
                    width: '48px',
                    height: '14px',
                    borderBottom: '2px solid #9a9a9a',
                    display: 'inline-block',
                  }}
                />
                <span>bálsamos</span>
                <span
                  style={{
                    width: '48px',
                    height: '14px',
                    borderBottom: '2px solid #9a9a9a',
                    display: 'inline-block',
                  }}
                />
              </div>

              {alforgeCards.map((card) => {
                const maxCharges = Math.min(4, Math.max(1, getCardMaxCharges(card)));
                return (
                  <div
                    key={card.id}
                    style={{
                      fontSize: '12px',
                      color: '#bdbdbd',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginTop: '3px',
                    }}
                  >
                    <span
                      style={{
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        paddingRight: '8px',
                      }}
                    >
                      {card.titulo}
                    </span>
                    <span style={{ display: 'inline-flex', gap: '3px', flexShrink: 0 }}>
                      {Array.from({ length: maxCharges }).map((_, i) => (
                        <span
                          key={i}
                          style={{
                            display: 'inline-block',
                            width: '13px',
                            height: '13px',
                            border: `2px solid ${accent}`,
                          }}
                        />
                      ))}
                    </span>
                  </div>
                );
              })}

              <div style={{ height: '16px', borderBottom: '2px solid #9a9a9a', marginTop: '3px' }} />
            </div>
          </div>

          {/* ── COLUNA 3: Perícias (2 colunas em fluxo vertical) + Dons & Rituais abertos ── */}
          <div style={{ minWidth: 0 }}>
            <h2
              style={{
                margin: 0,
                fontFamily: 'var(--font-gothic)',
                fontSize: '38px',
                fontWeight: 700,
                color: accent,
                lineHeight: 1,
              }}
            >
              perícias
            </h2>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gridTemplateRows: `repeat(${skillRowsPerCol}, auto)`,
                gridAutoFlow: 'column',
                columnGap: '14px',
                marginTop: '4px',
              }}
            >
              {sortedSkills.map((row) => {
                const isD4 = row.die === 'd4';
                const isHigh = DIE_SIDES[row.die] >= 8;
                const fontSize = isHigh ? '16px' : '13.5px';
                return (
                  <div
                    key={row.key}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '1px 3px',
                    }}
                  >
                    <span
                      style={{
                        fontFamily: 'var(--font-anton)',
                        fontSize,
                        textTransform: 'uppercase',
                        color: isD4 ? '#8a8a8a' : '#f2f2f2',
                        lineHeight: 1.2,
                      }}
                    >
                      {row.label}
                    </span>
                    <span
                      style={{
                        fontFamily: 'var(--font-anton)',
                        fontSize,
                        textTransform: 'uppercase',
                        color: isD4 ? '#8a8a8a' : accent,
                        lineHeight: 1.2,
                      }}
                    >
                      {row.die}
                    </span>
                  </div>
                );
              })}
            </div>

            <h2
              style={{
                margin: '8px 0 0',
                fontFamily: 'var(--font-gothic)',
                fontSize: '32px',
                fontWeight: 700,
                color: accent,
                lineHeight: 1,
              }}
            >
              dons
            </h2>

            {sheet.abilities.map((ab) => (
              <div
                key={ab.id}
                style={{
                  borderLeft: `5px solid ${accent}`,
                  padding: '2px 0 2px 9px',
                  marginTop: '6px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                  <span
                    style={{
                      fontFamily: 'var(--font-anton)',
                      fontSize: '15px',
                      textTransform: 'uppercase',
                      color: '#f2f2f2',
                    }}
                  >
                    {ab.name}
                  </span>
                  {ab.costPd ? (
                    <span style={{ fontSize: '11.5px', color: accent }}>−{ab.costPd} PD</span>
                  ) : null}
                </div>
                <div style={{ fontSize: '10.5px', lineHeight: 1.32, color: '#bdbdbd' }}>
                  <InlineMarkdown text={ab.desc} variant="screen" />
                </div>
              </div>
            ))}

            {ritualCards.map((rit) => (
              <div
                key={rit.id}
                style={{
                  borderLeft: `5px solid ${accent}`,
                  padding: '2px 0 2px 9px',
                  marginTop: '6px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                  <span
                    style={{
                      fontFamily: 'var(--font-anton)',
                      fontSize: '15px',
                      textTransform: 'uppercase',
                      color: '#f2f2f2',
                    }}
                  >
                    {rit.titulo} ({ELEMENTS[rit.elemento].label})
                  </span>
                  {rit.custo ? (
                    <span style={{ fontSize: '11.5px', color: accent }}>{rit.custo}</span>
                  ) : null}
                </div>
                <div style={{ fontSize: '10.5px', lineHeight: 1.32, color: '#bdbdbd' }}>
                  <InlineMarkdown text={rit.efeito} variant="screen" />
                </div>
              </div>
            ))}
          </div>

          </div>

          {/* ── RODAPÉ: Condições · Lesões · Traumas (em fluxo, nunca sobrepõe as colunas) ── */}
          <div
            style={{
              flexShrink: 0,
              marginTop: '8px',
              display: 'flex',
              gap: '18px',
              paddingTop: '8px',
              borderTop: '3px solid #2b2b2b',
              backgroundColor: '#0b0b0b',
            }}
          >
            <div style={{ flex: 1, minWidth: 0 }}>
              <span
                style={{
                  display: 'inline-block',
                  padding: '2px 9px',
                  backgroundColor: accent,
                  color: '#0b0b0b',
                  fontFamily: 'var(--font-anton)',
                  fontSize: '15px',
                  textTransform: 'uppercase',
                  transform: 'rotate(-1.5deg)',
                  lineHeight: 1.2,
                }}
              >
                condições
              </span>
              <div
                style={{
                  minHeight: '19px',
                  borderBottom: '2px solid #9a9a9a',
                  marginTop: '2px',
                  fontSize: '11px',
                  color: '#f2f2f2',
                }}
              >
                {sheet.conditions[0]?.name ?? ''}
              </div>
              <div
                style={{
                  minHeight: '19px',
                  borderBottom: '2px solid #9a9a9a',
                  marginTop: '2px',
                  fontSize: '11px',
                  color: '#f2f2f2',
                }}
              >
                {sheet.conditions[1]?.name ?? ''}
              </div>
            </div>

            <div style={{ flex: 1, minWidth: 0 }}>
              <span
                style={{
                  display: 'inline-block',
                  padding: '2px 9px',
                  backgroundColor: '#f2f2f2',
                  color: '#0b0b0b',
                  fontFamily: 'var(--font-anton)',
                  fontSize: '15px',
                  textTransform: 'uppercase',
                  transform: 'rotate(1deg)',
                  lineHeight: 1.2,
                }}
              >
                lesões
              </span>
              <div
                style={{
                  minHeight: '19px',
                  borderBottom: '2px solid #9a9a9a',
                  marginTop: '2px',
                  fontSize: '11px',
                  color: '#f2f2f2',
                }}
              >
                {sheet.lesions[0]?.name ?? ''}
              </div>
              <div
                style={{
                  minHeight: '19px',
                  borderBottom: '2px solid #9a9a9a',
                  marginTop: '2px',
                  fontSize: '11px',
                  color: '#f2f2f2',
                }}
              >
                {sheet.lesions[1]?.name ?? ''}
              </div>
            </div>

            <div style={{ flex: 1, minWidth: 0 }}>
              <span
                style={{
                  display: 'inline-block',
                  padding: '1px 9px',
                  border: '2px solid #f2f2f2',
                  color: '#f2f2f2',
                  fontFamily: 'var(--font-anton)',
                  fontSize: '15px',
                  textTransform: 'uppercase',
                  lineHeight: 1.2,
                }}
              >
                traumas
              </span>
              <div
                style={{
                  minHeight: '19px',
                  borderBottom: '2px solid #9a9a9a',
                  marginTop: '2px',
                  fontSize: '11px',
                  color: '#f2f2f2',
                }}
              >
                {sheet.traumas[0]?.name ?? ''}
              </div>
              <div
                style={{
                  minHeight: '19px',
                  borderBottom: '2px solid #9a9a9a',
                  marginTop: '2px',
                  fontSize: '11px',
                  color: '#f2f2f2',
                }}
              >
                {sheet.traumas[1]?.name ?? ''}
              </div>
            </div>
          </div>
        </article>
      </div>
    </div>
  );
};

interface PrintPreviewModalProps {
  open: boolean;
  sheet: CharacterSheet;
  personalCards: CardData[];
  ritualCards: CardData[];
  partyCards: CardData[];
  onClose: () => void;
}

export const PrintPreviewModal: React.FC<PrintPreviewModalProps> = ({
  open,
  sheet,
  personalCards,
  ritualCards,
  partyCards,
  onClose,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-z-black/95 print:static print:block print:bg-z-black"
      role="dialog"
      aria-modal="true"
      aria-label={`Prévia A4 para impressão — ${sheet.name}`}
    >
      <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b-[3px] border-z-paper bg-z-black px-5 py-3">
        <div>
          <h2 className="z-title text-[24px] leading-tight text-z-paper">
            Folha A4 Zine — {sheet.name}
          </h2>
          <p className="font-typewriter text-[12px] text-z-ink3">
            A4 paisagem em 1 página (ativa “Gráficos de segundo plano” no diálogo de impressão; sem notas secretas do Mestre).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="z-btn-primary ctl-lg gap-1.5"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            <span>Imprimir / Salvar PDF A4</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="z-btn ctl-lg gap-1.5"
          >
            <X className="h-4 w-4" aria-hidden="true" />
            <span>Fechar</span>
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-auto print:overflow-visible">
        <PrintableSheetA4
          sheet={sheet}
          personalCards={personalCards}
          ritualCards={ritualCards}
          partyCards={partyCards}
        />
      </div>
    </div>
  );
};
