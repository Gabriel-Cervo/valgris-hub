import React, { useEffect } from 'react';
import { Printer, X } from 'lucide-react';
import { ATTRIBUTES, ELEMENTS, SKILLS, TIER_BONUS } from '../../lib/op2-rules';
import type { AttributeKey, CardData, CharacterSheet } from '../../types';
import { InlineMarkdown } from './InlineMarkdown';
import {
  MAX_BOND_POINTS,
  getCardChargesUsed,
  getCardMaxCharges,
  getRelationPointsRemaining,
  getVisiblePersonalClocks,
} from './sheet-utils';

interface PrintableSheetA4Props {
  sheet: CharacterSheet;
  personalCards: CardData[];
  ritualCards: CardData[];
  partyCards: CardData[];
}

const PrintPipRow: React.FC<{ total: number; current: number; maxVisible?: number }> = ({
  total,
  current,
  maxVisible = 20,
}) => {
  const count = Math.min(Math.max(0, total), maxVisible);
  if (count === 0) return <span style={{ fontSize: '9px', color: '#6B7280' }}>—</span>;
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '3px', marginTop: '4px' }}>
      {Array.from({ length: count }, (_, idx) => {
        const filled = idx < current;
        return (
          <span
            key={idx}
            style={{
              display: 'inline-block',
              width: '9px',
              height: '9px',
              borderRadius: '2px',
              border: '1px solid #1F2937',
              backgroundColor: filled ? '#1F2937' : '#FFFFFF',
            }}
          />
        );
      })}
    </div>
  );
};

/**
 * Folha A4 (210mm x 297mm, 2 páginas) otimizada para impressão econômica em tinta.
 * NUNCA inclui `dmNotes` nem `secretNotes` para evitar vazamento acidental na mesa física.
 */
export const PrintableSheetA4: React.FC<PrintableSheetA4Props> = ({
  sheet,
  personalCards,
  ritualCards,
  partyCards,
}) => {
  const personalClocks = getVisiblePersonalClocks(sheet.clocks);
  const allMarks = [...sheet.lesions, ...sheet.traumas, ...sheet.conditions];
  const halfSkills = Math.ceil(SKILLS.length / 2);
  const leftSkills = SKILLS.slice(0, halfSkills);
  const rightSkills = SKILLS.slice(halfSkills);

  return (
    <div className="a4-preview-wrapper">
      {/* PÁGINA 1 — FRENTE (Identidade, Atributos, Vitais, 20 Perícias, Ataques & Habilidades) */}
      <div className="a4-scale-box">
        <article
          className="a4-sheet"
          style={{
            padding: '11mm 12mm',
            fontFamily: '"IBM Plex Sans", system-ui, sans-serif',
            color: '#18181B',
            backgroundColor: '#FFFFFF',
            display: 'flex',
            flexDirection: 'column',
            gap: '4mm',
          }}
        >
          {/* Cabeçalho editorial */}
          <header
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              borderBottom: '1.5px solid #18181B',
              paddingBottom: '3mm',
            }}
          >
            <div>
              <div
                style={{
                  fontSize: '8px',
                  letterSpacing: '0.14em',
                  textTransform: 'uppercase',
                  color: '#52525B',
                }}
              >
                Ordem Paranormal 2 · Beta 1.2 · França Medieval (Século XIII)
              </div>
              <h1
                style={{
                  margin: '1mm 0 0',
                  fontFamily: '"Cormorant Garamond", Georgia, serif',
                  fontSize: '20px',
                  fontWeight: 700,
                  letterSpacing: '0.03em',
                  color: '#09090B',
                }}
              >
                {sheet.name}
                {sheet.alias ? (
                  <span style={{ fontSize: '13px', fontWeight: 500, color: '#3F3F46' }}>
                    {' '}
                    ({sheet.alias})
                  </span>
                ) : null}
              </h1>
            </div>

            <div
              style={{
                textAlign: 'right',
                fontSize: '10px',
                lineHeight: 1.5,
                color: '#27272A',
              }}
            >
              <div>
                <strong>{sheet.profile}</strong> · {sheet.vocation}
              </div>
              <div className="tabular-nums">
                Nível <strong>{sheet.level}</strong> ({TIER_BONUS[sheet.tier]?.label ?? sheet.tier})
                {sheet.playerName ? ` · Jogador: ${sheet.playerName}` : ''}
              </div>
            </div>
          </header>

          {/* Faixa superior: Atributos + Vitais (PV / PD / PA / Pavor) */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.65fr', gap: '4mm' }}>
            {/* Atributos */}
            <div
              style={{
                border: '1px solid #D4D4D8',
                borderRadius: '4px',
                padding: '3mm',
              }}
            >
              <div
                style={{
                  fontFamily: '"Cormorant Garamond", Georgia, serif',
                  fontSize: '9px',
                  fontWeight: 700,
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  color: '#1E3A8A',
                  marginBottom: '2mm',
                }}
              >
                Atributos
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '2mm' }}>
                {(['fisico', 'mente', 'emocao'] as AttributeKey[]).map((key) => (
                  <div
                    key={key}
                    style={{
                      border: '1px solid #A1A1AA',
                      borderRadius: '4px',
                      padding: '2.5mm 1.5mm',
                      textAlign: 'center',
                    }}
                  >
                    <div
                      style={{
                        fontSize: '8px',
                        textTransform: 'uppercase',
                        letterSpacing: '0.06em',
                        color: '#52525B',
                      }}
                    >
                      {ATTRIBUTES[key].label}
                    </div>
                    <div
                      className="tabular-nums"
                      style={{
                        fontFamily: '"Cormorant Garamond", Georgia, serif',
                        fontSize: '17px',
                        fontWeight: 700,
                        marginTop: '1mm',
                        color: '#09090B',
                      }}
                    >
                      {sheet.attributes[key]}
                    </div>
                  </div>
                ))}
              </div>
              <div
                style={{
                  marginTop: '2.5mm',
                  fontSize: '8.5px',
                  color: '#52525B',
                  display: 'flex',
                  justifyContent: 'space-between',
                }}
              >
                <span>Dado de Pavor:</span>
                <strong className="tabular-nums" style={{ color: '#18181B' }}>
                  {sheet.dreadDie ?? 'Nenhum'}
                </strong>
              </div>
            </div>

            {/* Vitais PV / PD / PA */}
            <div
              style={{
                border: '1px solid #D4D4D8',
                borderRadius: '4px',
                padding: '3mm',
                display: 'grid',
                gridTemplateColumns: '1fr 1fr 0.7fr',
                gap: '3mm',
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9.5px' }}>
                  <strong>PV</strong>
                  <span className="tabular-nums">
                    {sheet.pv.current} / {sheet.pv.max}
                  </span>
                </div>
                <PrintPipRow total={sheet.pv.max} current={sheet.pv.current} />
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9.5px' }}>
                  <strong>PD</strong>
                  <span className="tabular-nums">
                    {sheet.pd.current} / {sheet.pd.max}
                  </span>
                </div>
                <PrintPipRow total={sheet.pd.max} current={sheet.pd.current} />
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9.5px' }}>
                  <strong>PA</strong>
                  <span className="tabular-nums">
                    {sheet.pa.current} / {sheet.pa.max}
                  </span>
                </div>
                <PrintPipRow total={sheet.pa.max} current={sheet.pa.current} maxVisible={12} />
              </div>
            </div>
          </div>

          {/* Perícias (20 oficiais em 2 colunas + Aptidões / Ofícios) */}
          <section
            style={{
              border: '1px solid #D4D4D8',
              borderRadius: '4px',
              padding: '3mm',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '2mm',
              }}
            >
              <h2
                style={{
                  margin: 0,
                  fontFamily: '"Cormorant Garamond", Georgia, serif',
                  fontSize: '9.5px',
                  fontWeight: 700,
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  color: '#1E3A8A',
                }}
              >
                Perícias (20 oficiais — Beta 1.2)
              </h2>
              {sheet.prepAdvantage && (
                <span style={{ fontSize: '8.5px', color: '#3F3F46' }}>
                  <strong>Preparação:</strong> {sheet.prepAdvantage}
                </span>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4mm' }}>
              {[leftSkills, rightSkills].map((group, colIdx) => (
                <table
                  key={colIdx}
                  style={{ width: '100%', borderCollapse: 'collapse', fontSize: '9.2px' }}
                >
                  <tbody>
                    {group.map((def) => {
                      const die = sheet.skills[def.id];
                      const trained = die !== 'd4';
                      return (
                        <tr key={def.id} style={{ borderBottom: '0.5px solid #E4E4E7' }}>
                          <td
                            style={{
                              padding: '1.1mm 0',
                              fontWeight: trained ? 700 : 400,
                              color: trained ? '#09090B' : '#52525B',
                            }}
                          >
                            {def.label}
                          </td>
                          <td style={{ padding: '1.1mm 2mm', fontSize: '8px', color: '#71717A' }}>
                            {ATTRIBUTES[def.attribute].short}
                          </td>
                          <td
                            className="tabular-nums"
                            style={{
                              padding: '1.1mm 0',
                              textAlign: 'right',
                              fontWeight: trained ? 700 : 500,
                              color: trained ? '#1E3A8A' : '#71717A',
                            }}
                          >
                            {die}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              ))}
            </div>

            {(sheet.aptitudes.length > 0 || sheet.crafts.length > 0) && (
              <div
                style={{
                  marginTop: '2.5mm',
                  paddingTop: '2mm',
                  borderTop: '0.75px solid #D4D4D8',
                  fontSize: '8.8px',
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '4mm',
                }}
              >
                {sheet.aptitudes.length > 0 && (
                  <div>
                    <strong>Aptidões:</strong>{' '}
                    {sheet.aptitudes.map((a) => `${a.name} (${a.die})`).join(' · ')}
                  </div>
                )}
                {sheet.crafts.length > 0 && (
                  <div>
                    <strong>Ofícios:</strong>{' '}
                    {sheet.crafts.map((c) => `${c.name} (${c.die})`).join(' · ')}
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Ataques & Habilidades lado a lado */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: '4mm', flex: 1 }}>
            {/* Ataques */}
            <section
              style={{
                border: '1px solid #D4D4D8',
                borderRadius: '4px',
                padding: '3mm',
              }}
            >
              <h2
                style={{
                  margin: '0 0 2mm',
                  fontFamily: '"Cormorant Garamond", Georgia, serif',
                  fontSize: '9.5px',
                  fontWeight: 700,
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  color: '#1E3A8A',
                }}
              >
                Ataques
              </h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '2.5mm' }}>
                {sheet.attacks.length === 0 ? (
                  <p style={{ fontSize: '9px', color: '#71717A', margin: 0 }}>Nenhum ataque.</p>
                ) : (
                  sheet.attacks.map((atk) => (
                    <div
                      key={atk.id}
                      style={{
                        borderBottom: '0.5px solid #E4E4E7',
                        paddingBottom: '2mm',
                        fontSize: '9px',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '2mm' }}>
                        <strong>{atk.name}</strong>
                        <span className="tabular-nums" style={{ fontWeight: 600, color: '#1E3A8A' }}>
                          {atk.damageFormula}
                        </span>
                      </div>
                      <div style={{ marginTop: '0.8mm', color: '#3F3F46', lineHeight: 1.35 }}>
                        <InlineMarkdown text={atk.desc} variant="print" />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>

            {/* Habilidades */}
            <section
              style={{
                border: '1px solid #D4D4D8',
                borderRadius: '4px',
                padding: '3mm',
              }}
            >
              <h2
                style={{
                  margin: '0 0 2mm',
                  fontFamily: '"Cormorant Garamond", Georgia, serif',
                  fontSize: '9.5px',
                  fontWeight: 700,
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  color: '#1E3A8A',
                }}
              >
                Habilidades & Rituais
              </h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '2.2mm' }}>
                {sheet.abilities.map((ab) => (
                  <div
                    key={ab.id}
                    style={{
                      borderBottom: '0.5px solid #E4E4E7',
                      paddingBottom: '1.8mm',
                      fontSize: '8.8px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '2mm' }}>
                      <strong>{ab.name}</strong>
                      {ab.costPd ? (
                        <span className="tabular-nums" style={{ fontWeight: 600, color: '#1E3A8A' }}>
                          {ab.costPd} PD
                        </span>
                      ) : null}
                    </div>
                    <div style={{ marginTop: '0.6mm', color: '#3F3F46', lineHeight: 1.35 }}>
                      <InlineMarkdown text={ab.desc} variant="print" />
                    </div>
                  </div>
                ))}
                {ritualCards.map((rit) => (
                  <div
                    key={rit.id}
                    style={{
                      borderBottom: '0.5px solid #E4E4E7',
                      paddingBottom: '1.8mm',
                      fontSize: '8.8px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '2mm' }}>
                      <strong>
                        {rit.titulo} ({ELEMENTS[rit.elemento].label})
                      </strong>
                      <span>{rit.custo ?? ''}</span>
                    </div>
                    <div style={{ marginTop: '0.6mm', color: '#3F3F46', lineHeight: 1.35 }}>
                      <InlineMarkdown text={rit.efeito} variant="print" />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <footer
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: '8px',
              color: '#71717A',
              borderTop: '0.5px solid #D4D4D8',
              paddingTop: '1.5mm',
            }}
          >
            <span>Valgris Hub — Ficha de Personagem (OP2 Beta 1.2)</span>
            <span>Página 1 / 2 · Frente</span>
          </footer>
        </article>
      </div>

      {/* PÁGINA 2 — VERSO (Equipamento, Cartas com Cargas ○ ○ ○, Relações, Lesões/Traumas & História) */}
      <div className="a4-scale-box">
        <article
          className="a4-sheet"
          style={{
            padding: '11mm 12mm',
            fontFamily: '"IBM Plex Sans", system-ui, sans-serif',
            color: '#18181B',
            backgroundColor: '#FFFFFF',
            display: 'flex',
            flexDirection: 'column',
            gap: '4mm',
          }}
        >
          <header
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'baseline',
              borderBottom: '1.5px solid #18181B',
              paddingBottom: '2.5mm',
            }}
          >
            <h1
              style={{
                margin: 0,
                fontFamily: '"Cormorant Garamond", Georgia, serif',
                fontSize: '16px',
                fontWeight: 700,
              }}
            >
              {sheet.name} — Verso, Equipamento & Vínculos
            </h1>
            <span style={{ fontSize: '9px', color: '#52525B' }}>
              {sheet.profile} · {sheet.vocation} · Nível {sheet.level}
            </span>
          </header>

          {/* Equipamento & Cartas Vinculadas */}
          <section
            style={{
              border: '1px solid #D4D4D8',
              borderRadius: '4px',
              padding: '3mm',
            }}
          >
            <h2
              style={{
                margin: '0 0 2mm',
                fontFamily: '"Cormorant Garamond", Georgia, serif',
                fontSize: '9.5px',
                fontWeight: 700,
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
                color: '#1E3A8A',
              }}
            >
              Equipamento & Cartas Vinculadas
            </h2>
            {sheet.equipmentNotes && (
              <p style={{ margin: '0 0 2.5mm', fontSize: '9px', color: '#27272A', lineHeight: 1.4 }}>
                <InlineMarkdown text={sheet.equipmentNotes} variant="print" />
              </p>
            )}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2.5mm' }}>
              {[...personalCards, ...partyCards].map((card) => {
                const max = getCardMaxCharges(card);
                const used = getCardChargesUsed(sheet, card);
                return (
                  <div
                    key={card.id}
                    style={{
                      border: '0.75px solid #D4D4D8',
                      borderRadius: '3px',
                      padding: '2mm',
                      fontSize: '8.5px',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '2mm',
                      }}
                    >
                      <strong>{card.titulo}</strong>
                      {max > 0 && (
                        <span className="tabular-nums" style={{ letterSpacing: '2px', fontSize: '10px' }}>
                          {Array.from({ length: max }, (_, i) => (i < used ? '●' : '○')).join('')}
                        </span>
                      )}
                    </div>
                    <div style={{ marginTop: '0.8mm', color: '#3F3F46', lineHeight: 1.3 }}>
                      <InlineMarkdown text={card.efeito} variant="print" />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Relações + Lesões / Traumas / Condições */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4mm' }}>
            <section
              style={{
                border: '1px solid #D4D4D8',
                borderRadius: '4px',
                padding: '3mm',
              }}
            >
              <h2
                style={{
                  margin: '0 0 2mm',
                  fontFamily: '"Cormorant Garamond", Georgia, serif',
                  fontSize: '9.5px',
                  fontWeight: 700,
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  color: '#1E3A8A',
                }}
              >
                Relações & Vínculos (3 pontos / missão)
              </h2>
              {sheet.relations.length === 0 ? (
                <div style={{ fontSize: '8.5px', color: '#71717A', lineHeight: 2.2 }}>
                  <div>_________________________________________ ○ ○ ○</div>
                  <div>_________________________________________ ○ ○ ○</div>
                  <div>_________________________________________ ○ ○ ○</div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2mm' }}>
                  {sheet.relations.map((rel) => {
                    const rem = getRelationPointsRemaining(sheet, rel.id);
                    return (
                      <div
                        key={rel.id}
                        style={{
                          borderBottom: '0.5px solid #E4E4E7',
                          paddingBottom: '1.5mm',
                          fontSize: '8.8px',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <strong>{rel.target}</strong>
                          <span style={{ letterSpacing: '2px', fontSize: '10px' }}>
                            {Array.from({ length: MAX_BOND_POINTS }, (_, i) =>
                              i < rem ? '●' : '○'
                            ).join('')}
                          </span>
                        </div>
                        <div style={{ color: '#3F3F46', marginTop: '0.5mm' }}>{rel.bond}</div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <section
              style={{
                border: '1px solid #D4D4D8',
                borderRadius: '4px',
                padding: '3mm',
              }}
            >
              <h2
                style={{
                  margin: '0 0 2mm',
                  fontFamily: '"Cormorant Garamond", Georgia, serif',
                  fontSize: '9.5px',
                  fontWeight: 700,
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  color: '#991B1B',
                }}
              >
                Lesões, Traumas & Condições
              </h2>
              {allMarks.length === 0 ? (
                <div style={{ fontSize: '8.5px', color: '#71717A', lineHeight: 2.2 }}>
                  <div>Nenhuma sequela ativa no momento.</div>
                  <div>_____________________________________________</div>
                  <div>_____________________________________________</div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.8mm' }}>
                  {allMarks.map((m) => (
                    <div
                      key={m.id}
                      style={{
                        borderBottom: '0.5px solid #E4E4E7',
                        paddingBottom: '1.5mm',
                        fontSize: '8.6px',
                      }}
                    >
                      <strong>
                        {m.name} ({m.category})
                      </strong>
                      : {m.effect}
                    </div>
                  ))}
                </div>
              )}

              {personalClocks.length > 0 && (
                <div style={{ marginTop: '3mm', paddingTop: '2mm', borderTop: '0.75px solid #D4D4D8' }}>
                  <strong style={{ fontSize: '8.5px', color: '#1E3A8A' }}>Relógios Pessoais:</strong>
                  {personalClocks.map((c) => (
                    <div
                      key={c.id}
                      className="tabular-nums"
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '8.5px',
                        marginTop: '1mm',
                      }}
                    >
                      <span>{c.title}</span>
                      <span>
                        {c.filled} / {c.total}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* História & Notas Pessoais */}
          <section
            style={{
              border: '1px solid #D4D4D8',
              borderRadius: '4px',
              padding: '3mm',
              flex: 1,
            }}
          >
            <h2
              style={{
                margin: '0 0 2mm',
                fontFamily: '"Cormorant Garamond", Georgia, serif',
                fontSize: '9.5px',
                fontWeight: 700,
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
                color: '#1E3A8A',
              }}
            >
              História, Resumo & Notas de Mesa
            </h2>
            <div
              style={{
                fontSize: '9px',
                lineHeight: 1.5,
                color: '#27272A',
                whiteSpace: 'pre-wrap',
              }}
            >
              {sheet.publicNotes ? (
                <InlineMarkdown text={sheet.publicNotes} variant="print" />
              ) : (
                ''
              )}
            </div>
          </section>

          <footer
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: '8px',
              color: '#71717A',
              borderTop: '0.5px solid #D4D4D8',
              paddingTop: '1.5mm',
            }}
          >
            <span>Valgris Hub — Ficha de Personagem (OP2 Beta 1.2)</span>
            <span>Página 2 / 2 · Verso</span>
          </footer>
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
      className="fixed inset-0 z-50 flex flex-col bg-void/95 print:static print:block print:bg-white"
      role="dialog"
      aria-modal="true"
      aria-label={`Prévia A4 para impressão — ${sheet.name}`}
    >
      <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-line bg-void px-5 py-3">
        <div>
          <h2 className="font-display text-[20px] font-semibold leading-tight text-ink">
            Prévia de impressão A4 — {sheet.name}
          </h2>
          <p className="text-[13px] text-ink-muted">
            Layout branco econômico de tinta em 2 páginas A4 (sem notas secretas do Mestre).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="btn-primary inline-flex items-center gap-1.5 rounded-[2px] px-3.5 py-2 text-[13px] font-medium"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            <span>Imprimir / Salvar PDF A4</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="btn-secondary inline-flex items-center gap-1.5 rounded-[2px] px-3 py-2 text-[13px] font-medium"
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
