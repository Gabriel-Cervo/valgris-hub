import React from 'react';

interface ChargePipsProps {
  /** Nome da carta, para os rótulos de leitor de tela */
  title: string;
  max: number;
  used: number;
  editable: boolean;
  onToggle: (pipIndex: number) => void;
  /** `ink` nas cartas do PJ, `brass` nas cartas do grupo */
  tone?: 'ink' | 'brass';
  className?: string;
}

/** Bolinhas de carga clicáveis ○ ○ ○ (gasta = preenchida). */
export const ChargePips: React.FC<ChargePipsProps> = ({
  title,
  max,
  used,
  editable,
  onToggle,
  tone = 'ink',
  className = '',
}) => {
  if (max <= 0) return null;
  const filled = tone === 'brass' ? 'border-z-app bg-z-app' : 'border-[var(--main)] bg-[var(--main)]';
  const hover =
    tone === 'brass'
      ? '[@media(hover:hover)]:group-hover/pip:border-z-app'
      : '[@media(hover:hover)]:group-hover/pip:border-z-paper';
  return (
    <div className={`flex shrink-0 items-center ${className}`} role="group" aria-label={`Cargas de ${title}`}>
      {Array.from({ length: max }, (_, idx) => {
        const spent = idx < used;
        return (
          <button
            key={idx}
            type="button"
            disabled={!editable}
            onClick={() => onToggle(idx)}
            title={
              editable ? (spent ? 'Carga gasta — clique para restaurar' : 'Carga disponível — clique para gastar') : undefined
            }
            aria-label={`Carga ${idx + 1} de ${max} (${spent ? 'gasta' : 'disponível'})`}
            aria-pressed={spent}
            className={`no-hit group/pip flex h-6 w-6 items-center justify-center ${editable ? 'cursor-pointer' : 'cursor-default'}`}
          >
            {/* Alvo de 24px (WCAG 2.2), desenho de 16px */}
            <span
              aria-hidden="true"
              className={`h-3.5 w-3.5 border-2 ${spent ? filled : `border-z-empty bg-z-black ${hover}`}`}
            />
          </button>
        );
      })}
    </div>
  );
};
