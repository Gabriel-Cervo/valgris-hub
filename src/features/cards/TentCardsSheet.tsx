import React from 'react';
import type { CharacterTentData } from './cardLogic';
import { A4_HEIGHT_MM, A4_WIDTH_MM } from './printLayout';

export interface TentCardItem {
  id: string;
  kind: 'pj' | 'membrana';
  character?: CharacterTentData;
}

interface TentCardsSheetProps {
  items: TentCardItem[];
  cropMarks: boolean;
  previewZoom: number;
}

const TENT_W_MM = 96;
const TENT_H_MM = 136;

const CornerMicroTick: React.FC = () => (
  <svg width="8" height="8" viewBox="0 0 10 10" fill="none" className="pointer-events-none block">
    <path d="M1 9V1H9" stroke="#8C8478" strokeWidth="1.1" strokeOpacity="0.85" />
    <polygon points="3.6,2.4 4.8,3.6 3.6,4.8 2.4,3.6" fill="#9A6728" fillOpacity="0.75" />
  </svg>
);

const PJTentCard: React.FC<{ character: CharacterTentData }> = ({ character }) => {
  const displayName = character.apelido
    ? `${character.apelido} (${character.nome})`
    : character.nome;

  return (
    <div
      className="relative flex flex-col overflow-hidden"
      style={{
        width: `${TENT_W_MM}mm`,
        height: `${TENT_H_MM}mm`,
        backgroundColor: '#FAF8F4',
        border: '0.25mm solid rgba(140, 132, 120, 0.35)',
        color: '#1A1B1E',
      }}
    >
      {/* TOP HALF (ROTATED 180°) = LADO DO MESTRE */}
      <div
        className="relative flex flex-col justify-between overflow-hidden"
        style={{
          height: `${TENT_H_MM / 2}mm`,
          padding: '3.6mm 4.4mm',
          transform: 'rotate(180deg)',
          backgroundColor: '#F3F1EC',
        }}
      >
        <div
          className="absolute pointer-events-none"
          style={{
            inset: '2mm',
            border: '0.6px solid rgba(140, 132, 120, 0.42)',
            borderRadius: '0.8mm',
          }}
        />

        <div
          className="relative z-10 flex items-center justify-between gap-2 pb-1.5"
          style={{ borderBottom: '0.6px solid rgba(140, 132, 120, 0.38)' }}
        >
          <div className="min-w-0">
            <div className="font-display font-bold text-[11px] leading-[1.1] text-[#16171A] truncate">
              {displayName}
            </div>
            <div className="font-sans text-[7px] text-[#52504A] truncate mt-0.5">
              {character.perfil} · {character.vocacao} · Nv. {character.nivel}
              {character.jogador ? ` · ${character.jogador}` : ''}
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0 font-sans tabular-nums">
            <span className="px-1.5 py-0.5 rounded-[2px] bg-[#6B151B] text-[#FDF7F6] font-bold text-[7.2px]">
              PV {character.pv}
            </span>
            <span className="px-1.5 py-0.5 rounded-[2px] bg-[#231C10] text-[#F9E6B3] font-bold text-[7.2px]">
              PD {character.pd}
            </span>
            <span className="px-1.5 py-0.5 rounded-[2px] bg-[#2B2D35] text-[#F2F2F3] font-bold text-[7.2px]">
              PA {character.pa}
            </span>
          </div>
        </div>

        <div
          className="relative z-10 grid grid-cols-3 divide-x my-1.5 text-center bg-[#FFFFFF]"
          style={{
            borderTop: '0.6px solid rgba(140, 132, 120, 0.4)',
            borderBottom: '0.6px solid rgba(140, 132, 120, 0.4)',
            borderColor: 'rgba(140, 132, 120, 0.4)',
          }}
        >
          <div className="py-1" style={{ borderColor: 'rgba(140, 132, 120, 0.32)' }}>
            <div className="font-sans text-[6.4px] uppercase tracking-[0.12em] text-[#64615A] font-semibold leading-tight">
              Físico
            </div>
            <div className="font-display font-bold text-[10.5px] text-[#16171A] leading-tight mt-0.5 tabular-nums">
              {character.atributos.fisico}
            </div>
          </div>
          <div className="py-1" style={{ borderColor: 'rgba(140, 132, 120, 0.32)' }}>
            <div className="font-sans text-[6.4px] uppercase tracking-[0.12em] text-[#64615A] font-semibold leading-tight">
              Mente
            </div>
            <div className="font-display font-bold text-[10.5px] text-[#16171A] leading-tight mt-0.5 tabular-nums">
              {character.atributos.mente}
            </div>
          </div>
          <div className="py-1" style={{ borderColor: 'rgba(140, 132, 120, 0.32)' }}>
            <div className="font-sans text-[6.4px] uppercase tracking-[0.12em] text-[#64615A] font-semibold leading-tight">
              Emoção
            </div>
            <div className="font-display font-bold text-[10.5px] text-[#16171A] leading-tight mt-0.5 tabular-nums">
              {character.atributos.emocao}
            </div>
          </div>
        </div>

        <div className="relative z-10 font-serif text-[7.8px] leading-[1.28] text-[#1A1B1E] space-y-0.5 flex-1 overflow-hidden">
          {character.ataquePrincipal && (
            <div className="line-clamp-2">
              <strong className="font-sans text-[7px] text-[#6B151B]">Ataque:</strong>{' '}
              {character.ataquePrincipal}
            </div>
          )}
          {character.periciasDestaque && (
            <div className="line-clamp-2">
              <strong className="font-sans text-[7px] text-[#1A1B1E]">Perícias:</strong>{' '}
              {character.periciasDestaque}
            </div>
          )}
          {character.habilidadesChave.length > 0 && (
            <div className="truncate">
              <strong className="font-sans text-[7px] text-[#1A1B1E]">Habilidades:</strong>{' '}
              {character.habilidadesChave.join(' · ')}
            </div>
          )}
        </div>

        <div
          className="relative z-10 flex justify-between font-sans font-semibold text-[6.4px] uppercase tracking-[0.12em] text-[#64615A] pt-1"
          style={{ borderTop: '0.5px solid rgba(140, 132, 120, 0.35)' }}
        >
          <span>Lado do Mestre (180°)</span>
          <span>OP2 · França Medieval</span>
        </div>
      </div>

      {/* FOLD LINE */}
      <div
        className="w-full relative z-20"
        style={{ borderTop: '0.35mm dashed rgba(140, 132, 120, 0.65)' }}
      />

      {/* BOTTOM HALF (UPRIGHT 0°) = LADO DOS JOGADORES */}
      <div
        className="relative flex flex-col items-center justify-between text-center overflow-hidden"
        style={{
          height: `${TENT_H_MM / 2}mm`,
          padding: '4.6mm 5.2mm',
          backgroundColor: '#FAF8F4',
        }}
      >
        <div
          className="absolute pointer-events-none"
          style={{
            inset: '2.2mm',
            border: '0.9px solid rgba(140, 132, 120, 0.72)',
            borderRadius: '0.8mm',
          }}
        />
        <div
          className="absolute pointer-events-none"
          style={{
            inset: '3.4mm',
            border: '0.5px solid rgba(140, 132, 120, 0.36)',
            borderRadius: '0.5mm',
          }}
        />
        <div className="absolute top-[1.6mm] left-[1.6mm]"><CornerMicroTick /></div>
        <div className="absolute top-[1.6mm] right-[1.6mm] scale-x-[-1]"><CornerMicroTick /></div>
        <div className="absolute bottom-[1.6mm] left-[1.6mm] scale-y-[-1]"><CornerMicroTick /></div>
        <div className="absolute bottom-[1.6mm] right-[1.6mm] scale-[-1]"><CornerMicroTick /></div>

        <div className="relative z-10 font-sans uppercase tracking-[0.22em] text-[6.7px] font-semibold text-[#9A6728]">
          Castelo de Valgris · Século XIII
        </div>

        <div className="relative z-10 my-auto">
          <div className="font-display font-bold text-[22px] leading-[1.08] text-[#16171A] tracking-[0.01em]">
            {character.apelido ? character.apelido : character.nome}
          </div>
          {character.apelido && (
            <div className="font-serif italic text-[10px] text-[#52504A] mt-0.5">
              {character.nome}
            </div>
          )}
          <div className="flex items-center justify-center gap-2 my-2">
            <span className="w-8 h-px bg-[#9A6728]/55" />
            <span className="text-[9px] leading-none text-[#9A6728]">✦</span>
            <span className="w-8 h-px bg-[#9A6728]/55" />
          </div>
          <div className="font-sans font-semibold text-[8px] uppercase tracking-[0.16em] text-[#4E4C47]">
            {character.vocacao} · {character.perfil}
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between w-full px-2 font-sans text-[7.4px] text-[#52504A]">
          <span className="font-semibold">Nível {character.nivel}</span>
          <span className="text-[#9A6728]">✦</span>
          <span>
            {character.jogador ? `Jogador: ${character.jogador}` : 'França Medieval'}
          </span>
        </div>
      </div>
    </div>
  );
};

const MembranaCountdownTentCard: React.FC = () => {
  const states = [
    { n: '1', name: 'Intacta', desc: 'Sem paran.', bg: '#FFFFFF', color: '#14232E', border: '#C9D6DF' },
    { n: '2', name: 'Estável', desc: '1º círculo', bg: '#E9F0F4', color: '#14232E', border: '#B2C5D3' },
    { n: '3', name: 'Danific.', desc: 'Padrão', bg: '#231C10', color: '#F9E6B3', border: '#231C10' },
    { n: '4', name: 'Arruin.', desc: '1=Contrafl.', bg: '#6B151B', color: '#FDF7F6', border: '#6B151B' },
    { n: '5', name: 'Rompida', desc: 'DT10/Pavor', bg: '#450A0E', color: '#FDF7F6', border: '#450A0E' },
  ];

  return (
    <div
      className="relative flex flex-col overflow-hidden"
      style={{
        width: `${TENT_W_MM}mm`,
        height: `${TENT_H_MM}mm`,
        backgroundColor: '#F6F9FB',
        border: '0.25mm solid rgba(77, 108, 128, 0.4)',
      }}
    >
      <div
        className="relative flex flex-col justify-between overflow-hidden"
        style={{
          height: `${TENT_H_MM / 2}mm`,
          padding: '3.6mm 4.4mm',
          transform: 'rotate(180deg)',
          backgroundColor: '#14232E',
          color: '#EDF5F9',
        }}
      >
        <div
          className="flex items-center justify-between pb-1.5"
          style={{ borderBottom: '0.6px solid rgba(237, 245, 249, 0.22)' }}
        >
          <span className="font-display font-bold text-[10px] tracking-[0.02em]">
            Membrana & Contagem — Mestre
          </span>
          <span className="font-sans font-medium text-[6.8px] text-[#93B5C9]">Clipe no topo</span>
        </div>

        <div className="font-serif text-[7.6px] leading-[1.3] space-y-0.5 my-1 text-[#DCEBF3]">
          <div><strong className="font-sans text-[7px] text-white">1. Intacta:</strong> zero paranormal; criatura rebaixa p/ Estável.</div>
          <div><strong className="font-sans text-[7px] text-white">2. Estável:</strong> sem manifestação; só 1º círculo; sem Medo.</div>
          <div><strong className="font-sans text-[7px] text-white">3. Danificada:</strong> padrão de casos; todos os círculos funcionam.</div>
          <div><strong className="font-sans text-[7px] text-white">4. Arruinada:</strong> +1 passo local; 1 = Contrafluxo; Disciplina –1.</div>
          <div><strong className="font-sans text-[7px] text-white">5. Rompida:</strong> entrar exige Disciplina DT 10 ou Dado de Pavor.</div>
        </div>

        <div
          className="px-2 py-1 font-sans text-[6.8px] leading-tight text-[#DCEBF3]"
          style={{
            backgroundColor: 'rgba(255,255,255,0.08)',
            borderLeft: '2px solid #93B5C9',
          }}
        >
          <strong className="text-white">Contagem (1–5):</strong> avance marcos quando o tempo corre ou em falhas críticas. Use clipe colorido no topo!
        </div>
      </div>

      <div
        className="w-full relative z-20"
        style={{ borderTop: '0.35mm dashed rgba(77, 108, 128, 0.7)' }}
      />

      <div
        className="relative flex flex-col justify-between overflow-hidden"
        style={{
          height: `${TENT_H_MM / 2}mm`,
          padding: '3.8mm 4.2mm',
          backgroundColor: '#F6F9FB',
          color: '#14232E',
        }}
      >
        <div className="text-center">
          <div className="font-sans uppercase tracking-[0.18em] text-[6.7px] font-bold text-[#2C4E63]">
            Estado da Membrana · Deslize o Clipe
          </div>
          <div className="grid grid-cols-5 gap-1 mt-1.5">
            {states.map((s) => (
              <div
                key={s.name}
                className="rounded-[0.8mm] py-1.5 px-0.5 text-center"
                style={{
                  backgroundColor: s.bg,
                  color: s.color,
                  border: `0.7px solid ${s.border}`,
                }}
              >
                <div className="font-display font-bold text-[8px] leading-tight">
                  {s.name}
                </div>
                <div className="font-sans font-medium text-[6.4px] opacity-85 mt-0.5 leading-[1.1]">
                  {s.desc}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="text-center mt-1">
          <div className="font-sans uppercase tracking-[0.18em] text-[6.7px] font-bold text-[#6B151B]">
            Contagem Regressiva da Ameaça / Solstício
          </div>
          <div className="grid grid-cols-5 gap-1.5 mt-1.5">
            {[1, 2, 3, 4, 5].map((n) => (
              <div
                key={n}
                className="rounded-[0.8mm] py-1.5 flex flex-col items-center justify-center"
                style={{
                  border: n === 5 ? '1px solid #6B151B' : '0.8px solid #B2C5D3',
                  backgroundColor: n === 5 ? '#F6ECEA' : '#FFFFFF',
                }}
              >
                <span
                  className="font-display font-bold text-[14px] leading-none tabular-nums"
                  style={{ color: n === 5 ? '#6B151B' : '#14232E' }}
                >
                  {n}
                </span>
                <span
                  className="font-sans font-semibold text-[6.4px] uppercase tracking-wider mt-0.5"
                  style={{ color: n === 5 ? '#6B151B' : '#4D6C80' }}
                >
                  {n === 5 ? 'Clímax' : `M${n}`}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export const TentCardsSheet: React.FC<TentCardsSheetProps> = ({
  items,
  cropMarks,
  previewZoom,
}) => {
  if (items.length === 0) {
    return (
      <div className="no-print text-center py-16 px-6 text-ink-muted">
        <p className="font-display font-semibold text-[22px] text-ink">
          Nenhum cavalete selecionado
        </p>
      </div>
    );
  }

  const pages: TentCardItem[][] = [];
  for (let i = 0; i < items.length; i += 4) {
    pages.push(items.slice(i, i + 4));
  }

  const gridW = TENT_W_MM * 2;
  const gridH = TENT_H_MM * 2;
  const offsetX = (A4_WIDTH_MM - gridW) / 2;
  const offsetY = (A4_HEIGHT_MM - gridH) / 2;

  const cropLines: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
  for (const x of [offsetX, offsetX + TENT_W_MM, offsetX + TENT_W_MM * 2]) {
    cropLines.push({ x1: x, y1: offsetY - 4, x2: x, y2: offsetY - 1 });
    cropLines.push({ x1: x, y1: offsetY + gridH + 1, x2: x, y2: offsetY + gridH + 4 });
  }
  for (const y of [offsetY, offsetY + TENT_H_MM, offsetY + TENT_H_MM * 2]) {
    cropLines.push({ x1: offsetX - 4, y1: y, x2: offsetX - 1, y2: y });
    cropLines.push({ x1: offsetX + gridW + 1, y1: y, x2: offsetX + gridW + 4, y2: y });
  }

  return (
    <div className="a4-preview-wrapper">
      {pages.map((pageItems, pIdx) => (
        <div
          key={pIdx}
          className="a4-scale-box relative"
          style={{
            width: `${A4_WIDTH_MM * previewZoom}mm`,
            height: `${A4_HEIGHT_MM * previewZoom}mm`,
          }}
        >
          <div className="no-print absolute -top-6 left-0 right-0 flex items-center justify-between text-[13px] font-medium text-ink-secondary">
            <span>
              Cavaletes dobráveis (Tent Cards) — Folha {pIdx + 1} de {pages.length}
            </span>
            <span className="tabular-nums text-ink-muted">
              A4 → 4 cavaletes (96 × 136 mm cada)
            </span>
          </div>

          <div
            className="a4-sheet origin-top-left"
            style={{ transform: `scale(${previewZoom})` }}
          >
            {cropMarks && (
              <svg
                viewBox={`0 0 ${A4_WIDTH_MM} ${A4_HEIGHT_MM}`}
                className="absolute inset-0 w-full h-full pointer-events-none z-30"
              >
                {cropLines.map((l, idx) => (
                  <g key={idx}>
                    <line
                      x1={l.x1}
                      y1={l.y1}
                      x2={l.x2}
                      y2={l.y2}
                      stroke="rgba(255,255,255,0.75)"
                      strokeWidth="0.52"
                    />
                    <line
                      x1={l.x1}
                      y1={l.y1}
                      x2={l.x2}
                      y2={l.y2}
                      stroke="#1E2024"
                      strokeWidth="0.24"
                    />
                  </g>
                ))}
              </svg>
            )}

            <div
              style={{
                position: 'absolute',
                left: `${offsetX}mm`,
                top: `${offsetY}mm`,
                display: 'grid',
                gridTemplateColumns: `repeat(2, ${TENT_W_MM}mm)`,
                gridTemplateRows: `repeat(2, ${TENT_H_MM}mm)`,
              }}
            >
              {pageItems.map((item) =>
                item.kind === 'membrana' ? (
                  <MembranaCountdownTentCard key={item.id} />
                ) : item.character ? (
                  <PJTentCard key={item.id} character={item.character} />
                ) : null
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};
