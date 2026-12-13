import React, { useEffect, useRef } from 'react';
import { ATTRIBUTES } from '../../../lib/op2-rules';
import type { AttributeKey, CardData, CharacterSheet, DieStep } from '../../../types';
import { PROFILE_ACCENTS } from '../utils/profile';
import { DieSeal } from '../DieSeal';
import { InlineMarkdown } from '../InlineMarkdown';
import { getCardMaxCharges } from '../sheet-utils';

const DREAD_STEPS: DieStep[] = ['d6', 'd8', 'd10', 'd12'];

/** Zonas de cor da ficha (DESIGN_SYSTEM §3.7): vida rosa, ataques papel, alforge âmbar. */
const ZONE_LIFE = '#d65a6e';
const ZONE_PAPER = '#eee4d2';
const ZONE_GEAR = '#e8b83c';

interface AttributesColumnProps {
  sheet: CharacterSheet;
  accent: string;
  alforgeCards: CardData[];
  pvCount: number;
  pdCount: number;
  paCount: number;
  /** Quantos itens do alforge cabem na frente; o resto vai para o verso. `null` = ainda não medido. */
  alforgeFit: number | null;
  /** Informa quantos itens cabem inteiros na lista (medido no navegador). */
  onAlforgeFit: (count: number) => void;
}

/** Coluna 2: atributos, vida, determinação, ataques, pavor e alforje, nas cores de zona da ficha. */
export const AttributesColumn: React.FC<AttributesColumnProps> = ({
  sheet,
  accent,
  alforgeCards,
  pvCount,
  pdCount,
  paCount,
  alforgeFit,
  onAlforgeFit,
}) => {
  const listRef = useRef<HTMLDivElement>(null);

  // Mede quais itens cabem inteiros na sobra da coluna. Todos são sempre renderizados (os que não
  // cabem ficam invisíveis), então a medida não depende do resultado e não oscila.
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const measure = () => {
      const limit = list.clientHeight;
      const rows = Array.from(list.querySelectorAll<HTMLElement>('[data-alforge-item]'));
      let fit = 0;
      while (fit < rows.length && rows[fit].offsetTop + rows[fit].offsetHeight <= limit) fit += 1;
      onAlforgeFit(fit);
    };
    measure();
    void document.fonts?.ready.then(measure);
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(list);
    return () => observer?.disconnect();
  }, [alforgeCards, sheet, onAlforgeFit]);

  const spilled = alforgeFit === null ? 0 : alforgeCards.length - alforgeFit;

  return (
    <div
      style={{ display: 'flex', flexDirection: 'column', gap: '9px', minWidth: 0, minHeight: 0, overflow: 'hidden' }}
    >
      {/* Atributos com dados poligonais */}
      <div>
        {(['fisico', 'mente', 'emocao'] as AttributeKey[]).map((key) => {
          const colColor = {
            fisico: ZONE_LIFE,
            mente: 'var(--z-mind)',
            emocao: PROFILE_ACCENTS.Vigilante,
          }[key];
          return (
            <div
              key={key}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '2px 0',
                borderBottom: '3px solid #342d26',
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
              backgroundColor: ZONE_LIFE,
              color: '#14110f',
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
              color: ZONE_LIFE,
              lineHeight: 1,
            }}
          >
            __
            <span style={{ fontSize: '14px', color: '#8a7f6c' }}>/{sheet.pv.max}</span>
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
                border: `2px solid ${ZONE_LIFE}`,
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
              backgroundColor: 'var(--z-mind)',
              color: '#14110f',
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
              color: 'var(--z-mind)',
              lineHeight: 1,
            }}
          >
            __
            <span style={{ fontSize: '14px', color: '#8a7f6c' }}>/{sheet.pd.max}</span>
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
                border: `2px solid var(--z-mind)`,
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
              color: '#eee4d2',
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
                  border: `2px solid ${accent}`,
                }}
              />
            ))}
          </div>
        </div>
      ) : null}

      {/* Ataques + Pavor/DT */}
      <div style={{ borderTop: '3px solid #342d26', paddingTop: '7px' }}>
        {sheet.attacks.length > 0 ? (
          <span
            style={{
              display: 'inline-block',
              padding: '2px 9px',
              backgroundColor: ZONE_PAPER,
              color: '#14110f',
              fontFamily: 'var(--font-anton)',
              fontSize: '15px',
              textTransform: 'uppercase',
              transform: 'rotate(1.5deg)',
              lineHeight: 1.2,
            }}
          >
            ataques
          </span>
        ) : null}
        {sheet.attacks.slice(0, 3).map((atk) => (
          <div key={atk.id} style={{ marginTop: '4px', lineHeight: 1.25 }}>
            <span
              style={{
                fontFamily: 'var(--font-anton)',
                fontSize: '16px',
                textTransform: 'uppercase',
                color: ZONE_PAPER,
              }}
            >
              {atk.name}
            </span>{' '}
            <span
              style={{
                fontSize: '10.5px',
                color: '#bfb3a0',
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
              color: '#eee4d2',
            }}
          >
            pavor
          </span>
          {DREAD_STEPS.map((step) => (
            <span
              key={step}
              style={{
                fontSize: '12px',
                color: '#eee4d2',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '3px',
              }}
            >
              <span
                style={{
                  width: '12px',
                  height: '12px',
                  border: `2px solid ${ZONE_PAPER}`,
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
              color: '#eee4d2',
              marginLeft: '4px',
            }}
          >
            dt
          </span>
          <span
            style={{
              width: '36px',
              height: '16px',
              borderBottom: '2px solid #9b8f7b',
              display: 'inline-block',
            }}
          />
        </div>
      </div>

      {/* Alforge (pratas e itens com caixinhas de carga vazadas; bálsamos entram como cartas de item) */}
      <div
        style={{
          borderTop: '3px solid #342d26',
          paddingTop: '7px',
          flex: 1,
          minHeight: 0,
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
        <span
          style={{
            display: 'inline-block',
            padding: '2px 9px',
            backgroundColor: ZONE_GEAR,
            color: '#14110f',
            fontFamily: 'var(--font-anton)',
            fontSize: '15px',
            textTransform: 'uppercase',
            transform: 'rotate(-1.5deg)',
            lineHeight: 1.2,
          }}
        >
          alforge
        </span>
          {spilled > 0 ? (
            <span style={{ fontSize: '11px', color: ZONE_GEAR }}>
              +{spilled} {spilled === 1 ? 'item' : 'itens'} no verso
            </span>
          ) : null}
        </div>
        <div
          style={{
            fontSize: '12px',
            color: '#bfb3a0',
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
              borderBottom: '2px solid #9b8f7b',
              display: 'inline-block',
            }}
          />
        </div>

        <div ref={listRef} style={{ position: 'relative', flex: 1, minHeight: 0, overflow: 'hidden' }}>
        {alforgeCards.map((card, idx) => {
          const maxCharges = Math.min(4, Math.max(1, getCardMaxCharges(card)));
          return (
            <div
              key={card.id}
              data-alforge-item=""
              aria-hidden={alforgeFit !== null && idx >= alforgeFit ? true : undefined}
              style={{
                visibility: alforgeFit !== null && idx >= alforgeFit ? 'hidden' : undefined,
                fontSize: '12px',
                color: '#bfb3a0',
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
                      border: `2px solid ${ZONE_GEAR}`,
                    }}
                  />
                ))}
              </span>
            </div>
          );
        })}

        {spilled > 0 ? null : (
          <div style={{ height: '16px', borderBottom: '2px solid #9b8f7b', marginTop: '3px' }} />
        )}
        </div>
      </div>
    </div>
  );
};
