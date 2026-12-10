import React from 'react';
import type { BaseBoardData } from './cardLogic';
import { A4_HEIGHT_MM, A4_WIDTH_MM } from './printLayout';

interface CastleBaseBoardSheetProps {
  base: BaseBoardData;
  previewZoom: number;
}

const COMPLICATIONS_1D8 = [
  { n: 1, title: 'Cobrador feudal', desc: 'Emissário exige imposto ou juramento.' },
  { n: 2, title: 'Olhos da Igreja', desc: 'Padre/inquisidor investiga boatos.' },
  { n: 3, title: 'Eco do passado', desc: 'Relíquia afina a Membrana local.' },
  { n: 4, title: 'Refugiado', desc: 'Alguém bate fugindo de perigo.' },
  { n: 5, title: 'Salteadores', desc: 'Bandidos vigiam a estrada da ruína.' },
  { n: 6, title: 'Atrito interno', desc: 'Conflito entre moradores do castelo.' },
  { n: 7, title: 'Escassez / Inverno', desc: 'Tempestade ou praga exige reparo.' },
  { n: 8, title: 'Sombra de Frente', desc: 'Uma Frente ativa bate à porta.' },
];

export const CastleBaseBoardSheet: React.FC<CastleBaseBoardSheetProps> = ({
  base,
  previewZoom,
}) => {
  const luz = base.arcanos.filter((a) => a.grupo === 'luz');
  const ambiguas = base.arcanos.filter((a) => a.grupo === 'ambigua');
  const perda = base.arcanos.filter((a) => a.grupo === 'perda');

  return (
    <div className="a4-preview-wrapper">
      <div
        className="a4-scale-box relative"
        style={{
          width: `${A4_WIDTH_MM * previewZoom}mm`,
          height: `${A4_HEIGHT_MM * previewZoom}mm`,
        }}
      >
        <div className="no-print absolute -top-6 left-0 right-0 flex items-center justify-between gap-2 whitespace-nowrap text-[13px] font-medium text-ink-secondary">
          <span className="truncate">Prancha A4 da Base — {base.nome}</span>
          <span className="tabular-nums shrink-0 text-ink-muted">
            A4 210 × 297 mm · Dobra ao meio
          </span>
        </div>

        <div
          className="a4-sheet origin-top-left flex flex-col"
          style={{
            transform: `scale(${previewZoom})`,
            backgroundColor: '#FAF8F4',
            color: '#1A1B1E',
          }}
        >
          {/* TOP HALF: BASE DASHBOARD (148.5 mm) */}
          <section
            className="relative flex flex-col justify-between"
            style={{
              height: '148.5mm',
              padding: '6.8mm 8.8mm 5.2mm',
              borderBottom: '0.35mm dashed rgba(140, 132, 120, 0.55)',
              backgroundColor: '#FAF8F4',
            }}
          >
            <div
              className="absolute pointer-events-none"
              style={{
                inset: '4mm 5.5mm 3mm',
                border: '0.8px solid rgba(140, 132, 120, 0.45)',
                borderRadius: '1.2mm',
              }}
            />

            <div
              className="relative z-10 flex items-end justify-between pb-2"
              style={{ borderBottom: '0.8px solid rgba(140, 132, 120, 0.38)' }}
            >
              <div>
                <div className="font-sans uppercase tracking-[0.2em] text-[7.2px] text-[#8A5A14] font-bold">
                  França Medieval · Ordem Paranormal 2 (Homebrew)
                </div>
                <h1 className="font-display text-[19px] font-bold tracking-[0.01em] text-[#16171A] leading-[1.08] mt-0.5">
                  {base.nome} — Prancha da Base
                </h1>
              </div>
              <div className="text-right">
                <div className="font-sans font-semibold text-[7px] uppercase tracking-[0.16em] text-[#64615A]">
                  Alas Ativas
                </div>
                <div className="flex flex-wrap gap-1 mt-1 justify-end max-w-[80mm]">
                  {base.alasAtivas.map((ala) => (
                    <span
                      key={ala}
                      className="px-2 py-0.5 rounded-[2px] text-[7.5px] font-semibold bg-[#1E2024] text-[#FAF8F4]"
                    >
                      {ala}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Trilha de Atenção */}
            <div className="relative z-10 mt-2">
              <div className="flex items-baseline justify-between mb-1.5 gap-2">
                <span className="font-display font-bold text-[10.5px] tracking-[0.02em] text-[#6B151B]">
                  Trilha de Nível de Atenção (0 – 6)
                </span>
                <span className="font-sans text-[7.2px] text-[#52504A]">
                  Sobe <strong>+1</strong> a cada 2 alas restauradas · Fim da Fase de Abrigo: role{' '}
                  <strong>1d12 ≤ Atenção</strong> (+1 temp. obra grande)
                </span>
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {[0, 1, 2, 3, 4, 5, 6].map((level) => {
                  const isCurrent = level === base.atencaoAtual;
                  const labels = [
                    'Ruína Silenciosa',
                    'Fumaça no Vale',
                    'Murmúrios',
                    'Olhares Curiosos',
                    'Notório no Feudo',
                    'Alvo de Cobrança',
                    'Cerco / Inquisição',
                  ];
                  return (
                    <div
                      key={level}
                      className="rounded-[1mm] py-1.5 px-1 text-center flex flex-col items-center justify-center"
                      style={{
                        backgroundColor: isCurrent ? '#6B151B' : '#FFFFFF',
                        border: isCurrent
                          ? '0.8px solid #6B151B'
                          : '0.7px solid #D8D3C9',
                        color: isCurrent ? '#FDF7F6' : '#1A1B1E',
                      }}
                    >
                      <div className="font-display text-[15px] font-bold leading-none tabular-nums">
                        {level}
                      </div>
                      <div
                        className="font-sans font-medium text-[6.6px] leading-[1.15] mt-1"
                        style={{ color: isCurrent ? 'rgba(253,247,246,0.9)' : '#52504A' }}
                      >
                        {labels[level]}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Columns */}
            <div
              className="relative z-10 mt-2.5 pt-2.5 grid grid-cols-12 gap-4 flex-1 min-h-0"
              style={{ borderTop: '0.6px solid rgba(140, 132, 120, 0.35)' }}
            >
              <div className="col-span-6 flex flex-col justify-between gap-2">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-display font-bold text-[10px] tracking-[0.02em] text-[#1A1B1E]">
                      Tesouro — Moedas de Prata
                    </span>
                    <span className="font-sans text-[7px] font-semibold px-1.5 py-0.5 rounded-[2px] bg-[#F2EFE9] text-[#262421] tabular-nums">
                      Atual: {base.pratasAtuais} pratas
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <div
                        key={i}
                        className="h-[8mm] rounded-[0.8mm] bg-[#FFFFFF] flex items-end justify-end p-1 text-[7.5px] font-semibold text-[#52504A] tabular-nums"
                        style={{ border: '0.7px solid #D8D3C9' }}
                      >
                        {i === 0 ? `${base.pratasAtuais}` : ''}
                      </div>
                    ))}
                  </div>
                  <div className="font-sans text-[7px] text-[#52504A] mt-1.5 leading-[1.3]">
                    <strong className="text-[#1A1B1E]">1–2 pratas:</strong> pousada/ferreiro ·{' '}
                    <strong className="text-[#1A1B1E]">3–10:</strong> armas/reformas ·{' '}
                    <strong className="text-[#1A1B1E]">Vilarejos:</strong> prefira escambo.
                  </div>
                </div>

                <div
                  className="pt-2 flex flex-col gap-2"
                  style={{ borderTop: '0.6px solid rgba(140, 132, 120, 0.32)' }}
                >
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-display font-bold text-[10px] tracking-[0.02em] text-[#1A1B1E]">
                        Dado de Suprimento
                      </span>
                      <div className="flex items-center gap-1">
                        {['d4', 'd6', 'd8', 'd10'].map((die) => (
                          <span
                            key={die}
                            className="px-2 py-0.5 rounded-[2px] text-[7.5px] font-bold tabular-nums"
                            style={{
                              backgroundColor:
                                die === base.dadoSuprimentoAtual ? '#1E2024' : '#FFFFFF',
                              color:
                                die === base.dadoSuprimentoAtual ? '#FAF8F4' : '#3A3935',
                              border:
                                die === base.dadoSuprimentoAtual
                                  ? '0.7px solid #1E2024'
                                  : '0.7px solid #D8D3C9',
                            }}
                          >
                            {die}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="font-sans text-[7px] text-[#52504A] leading-[1.3]">
                      Ao acampar ou viajar, role o dado atual: resultado{' '}
                      <strong className="text-[#1A1B1E]">1–2</strong> reduz 1 passo (reabastece no Castelo ou vila).
                    </div>
                  </div>

                  <div
                    className="px-2.5 py-2"
                    style={{
                      backgroundColor: '#F2EFE9',
                      borderLeft: '2px solid #9A6728',
                    }}
                  >
                    <div className="font-sans font-bold text-[7px] uppercase tracking-[0.08em] text-[#262421] mb-1">
                      Tempo no Castelo (1 atividade/PJ por abrigo)
                    </div>
                    <ul className="font-serif text-[7.8px] text-[#1A1B1E] leading-[1.36] space-y-1 list-disc pl-3.5">
                      <li>
                        <strong>Treinar perícia:</strong> +1 passo temp. (Mestre d10+: Relógio 3–4 = perm.)
                      </li>
                      <li>
                        <strong>Superar lesão:</strong> Relógio 3–4 fatias (+3 PD máx. e reduz sequela)
                      </li>
                      <li>
                        <strong>Fabricar/Consertar:</strong> DT 7/10/13/16 (conserto –3) · <strong>Trauma</strong> · <strong>Relação</strong>
                      </li>
                    </ul>
                  </div>

                  <div
                    className="font-serif italic text-[7.5px] text-[#52504A] pt-1.5"
                    style={{ borderTop: '0.6px solid rgba(140, 132, 120, 0.32)' }}
                  >
                    Descanso no Castelo recupera <strong className="not-italic font-sans text-[7.1px] text-[#1A1B1E]">PV totais</strong> e libera 1 atividade de Tempo no Castelo.
                  </div>
                </div>
              </div>

              <div
                className="col-span-6 pl-4 flex flex-col justify-between"
                style={{ borderLeft: '0.6px solid rgba(140, 132, 120, 0.32)' }}
              >
                <div>
                  <div className="font-display font-bold text-[10px] tracking-[0.02em] text-[#6B151B] mb-1">
                    Complicações no Castelo (1d8 se 1d12 ≤ Atenção)
                  </div>
                  <div className="divide-y" style={{ borderColor: 'rgba(140,132,120,0.22)' }}>
                    {COMPLICATIONS_1D8.map((c) => (
                      <div
                        key={c.n}
                        className="flex items-baseline gap-1.5 font-serif text-[7.9px] leading-[1.28] py-[2.5px]"
                        style={{ borderColor: 'rgba(140,132,120,0.22)' }}
                      >
                        <span className="font-display font-bold text-[9px] text-[#9A6728] w-3.5 shrink-0 tabular-nums">
                          {c.n}.
                        </span>
                        <span>
                          <strong className="font-sans text-[7.4px] text-[#1A1B1E]">
                            {c.title}:
                          </strong>{' '}
                          <span className="text-[#3A3B3F]">{c.desc}</span>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                <div
                  className="font-serif italic text-[7.6px] text-[#52504A] mt-1.5 pt-1.5"
                  style={{ borderTop: '0.6px solid rgba(140, 132, 120, 0.32)' }}
                >
                  Antes de partir: cada PJ escolhe{' '}
                  <strong className="not-italic font-sans text-[7.2px] text-[#1A1B1E]">
                    1 Vantagem de Preparação
                  </strong>{' '}
                  de uma ala ativa.
                </div>
              </div>
            </div>
          </section>

          {/* BOTTOM HALF: BIBLIOTECA INFINITA TAROT (148.5 mm) */}
          <section
            className="relative flex flex-col justify-between"
            style={{
              height: '148.5mm',
              padding: '5.2mm 8.8mm 6.8mm',
              backgroundColor: '#FBF9F4',
            }}
          >
            <div
              className="absolute pointer-events-none"
              style={{
                inset: '3mm 5.5mm 4mm',
                border: '0.8px solid rgba(176, 132, 45, 0.45)',
                borderRadius: '1.2mm',
              }}
            />

            <div
              className="relative z-10 flex items-end justify-between pb-1.5"
              style={{ borderBottom: '0.8px solid rgba(176, 132, 45, 0.38)' }}
            >
              <div>
                <div className="font-sans uppercase tracking-[0.18em] text-[6.8px] text-[#8A5A14] font-bold">
                  Conhecimento · Consulta de Tarot (22 Arcanos Maiores · Push Your Luck)
                </div>
                <h2 className="font-display text-[17px] font-bold text-[#231C10] leading-[1.08] mt-0.5">
                  A Biblioteca Infinita — Cola Rápida do Tarot
                </h2>
              </div>
              <div className="text-right font-serif italic text-[9px] text-[#6B501B]">
                &ldquo;Saber tudo é perder tudo.&rdquo;
              </div>
            </div>

            <div className="relative z-10 mt-2 grid grid-cols-12 gap-2.5">
              <div className="col-span-5 rounded-[0.8mm] px-2.5 py-2 bg-[#231C10] text-[#F9E6B3]">
                <div className="font-sans font-bold text-[6.8px] uppercase tracking-[0.12em] text-[#DEB048]">
                  Limite de Cartas por Passo de Bruxaria
                </div>
                <div className="flex items-center justify-between mt-1.5 text-[8px] font-medium tabular-nums">
                  <span>d4: <strong className="text-white">1</strong></span>
                  <span>d6: <strong className="text-white">2</strong></span>
                  <span>d8: <strong className="text-white">3</strong></span>
                  <span>d10: <strong className="text-white">4</strong></span>
                  <span>d12: <strong className="text-white">5</strong></span>
                  <span className="text-[#FBE5A4]">d20: <strong>6*</strong></span>
                </div>
                <div className="font-sans text-[6.8px] text-[#E5D4A8] mt-1 leading-tight">
                  Vire 1 carta por vez → <strong>Parar e sair</strong> ou <strong>Ir mais fundo</strong>.
                </div>
              </div>

              <div
                className="col-span-7 px-2.5 py-2 bg-[#FCF6F5] text-[#2A1416]"
                style={{
                  borderLeft: '2.5px solid #8E2428',
                  borderTop: '0.6px solid rgba(142, 36, 40, 0.22)',
                  borderRight: '0.6px solid rgba(142, 36, 40, 0.22)',
                  borderBottom: '0.6px solid rgba(142, 36, 40, 0.22)',
                }}
              >
                <div className="font-sans font-bold text-[7px] uppercase tracking-[0.1em] text-[#6B151B]">
                  Escalada de Preço (Cartas de Perda na mesma visita)
                </div>
                <div className="font-serif text-[7.5px] leading-[1.28] mt-0.5 space-y-0.5">
                  <div>
                    <strong className="font-sans text-[7px]">1ª perda:</strong> –<code>1d4 PD</code> <em>ou</em> esquece 1 detalhe recente na cena/dia.
                  </div>
                  <div>
                    <strong className="font-sans text-[7px]">2ª perda:</strong> –<code>1d6 PD</code> <strong>+</strong> marca forte (esquece lembrança / tempo passa / livro escreve verdade).
                  </div>
                  <div>
                    <strong className="font-sans text-[7px]">3ª+ perda:</strong> <code>Disciplina DT 10</code> ou –<code>2d4 PD</code> + consequência duradoura / avanço de contagem.
                  </div>
                </div>
              </div>
            </div>

            <div className="relative z-10 mt-2 grid grid-cols-3 gap-2.5 flex-1 min-h-0">
              <div
                className="p-2 bg-[#FFFFFF] flex flex-col"
                style={{
                  borderTop: '2.5px solid #A67518',
                  borderLeft: '0.6px solid #E2DDD4',
                  borderRight: '0.6px solid #E2DDD4',
                  borderBottom: '0.6px solid #E2DDD4',
                }}
              >
                <div
                  className="font-sans font-bold text-[7px] uppercase tracking-[0.1em] text-[#8A5A14] pb-1 mb-1.5"
                  style={{ borderBottom: '0.6px solid #EAE5DC' }}
                >
                  Luz / Guia ({luz.length}) · Sem Preço
                </div>
                <div className="space-y-1 flex-1">
                  {luz.map((a) => (
                    <div key={a.nome} className="font-serif text-[7.4px] leading-[1.24] text-[#2A2B2E]">
                      <strong className="font-sans text-[7px] text-[#231C10]">{a.nome}:</strong>{' '}
                      {a.foco}
                    </div>
                  ))}
                </div>
              </div>

              <div
                className="p-2 bg-[#FFFFFF] flex flex-col"
                style={{
                  borderTop: '2.5px solid #54534E',
                  borderLeft: '0.6px solid #E2DDD4',
                  borderRight: '0.6px solid #E2DDD4',
                  borderBottom: '0.6px solid #E2DDD4',
                }}
              >
                <div
                  className="font-sans font-bold text-[7px] uppercase tracking-[0.1em] text-[#3A3935] pb-1 mb-1.5"
                  style={{ borderBottom: '0.6px solid #EAE5DC' }}
                >
                  Ambíguas / Enigma ({ambiguas.length}) · Parcial
                </div>
                <div className="space-y-0.5 flex-1">
                  {ambiguas.map((a) => (
                    <div key={a.nome} className="font-serif text-[7.1px] leading-[1.2] text-[#2A2B2E]">
                      <strong className="font-sans text-[6.8px] text-[#1A1B1E]">{a.nome}:</strong>{' '}
                      {a.foco}
                    </div>
                  ))}
                </div>
              </div>

              <div
                className="p-2 bg-[#FFFFFF] flex flex-col"
                style={{
                  borderTop: '2.5px solid #8E2428',
                  borderLeft: '0.6px solid #E2DDD4',
                  borderRight: '0.6px solid #E2DDD4',
                  borderBottom: '0.6px solid #E2DDD4',
                }}
              >
                <div
                  className="font-sans font-bold text-[7px] uppercase tracking-[0.1em] text-[#6B151B] pb-1 mb-1.5"
                  style={{ borderBottom: '0.6px solid #EAE5DC' }}
                >
                  Preço / Perda ({perda.length}) · Escalada
                </div>
                <div className="space-y-1 flex-1">
                  {perda.map((a) => (
                    <div key={a.nome} className="font-serif text-[7.4px] leading-[1.24] text-[#2A2B2E]">
                      <strong className="font-sans text-[7px] text-[#6B151B]">{a.nome}:</strong>{' '}
                      {a.foco}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
