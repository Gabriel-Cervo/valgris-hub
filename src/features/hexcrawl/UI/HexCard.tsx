import { X } from 'lucide-react';
import type { AxialCoord, HexTile } from '../../../types';
import { hexDistance } from '../hexMath';

interface HexCardProps {
  hex: HexTile;
  partyHex: AxialCoord;
  hexScaleKm: number;
  onClose: () => void;
}

export function HexCard({ hex, partyHex, hexScaleKm, onClose }: HexCardProps) {
  const distHexes = hexDistance(partyHex, hex);
  const distKm = distHexes * hexScaleKm;
  const isHere = distHexes === 0;
  const isRumored = hex.visibility === 'rumored';

  const heading =
    hex.visibility === 'populated'
      ? hex.title || 'Região explorada'
      : isRumored
        ? hex.rumorTitle || hex.title || 'Rumor local'
        : 'Terreno explorado';

  const body =
    hex.visibility === 'populated'
      ? hex.description || 'Área conhecida pelo grupo.'
      : isRumored
        ? hex.rumorDescription ||
          hex.description ||
          'Boatos indicam que há algo a investigar nesta direção.'
        : 'Terreno mapeado pelo grupo, sem pontos de interesse marcados.';

  const hexLabel = distHexes === 1 ? '1 hex' : `${distHexes} hexes`;
  const metaParts: string[] = [
    isHere ? 'Grupo está aqui' : `${distKm} km do grupo (${hexLabel})`,
  ];
  if (hex.elevationMeters > 0) {
    metaParts.push(`${hex.elevationMeters} m`);
  }
  metaParts.push(`(${hex.q}, ${hex.r})`);

  return (
    <aside
      key={`${hex.q},${hex.r}`}
      className={`dossier-frame animate-dossier-in absolute bottom-4 left-4 right-4 z-20 mx-auto max-w-md rounded-[4px] border-line-strong bg-canvas/95 p-4 backdrop-blur-[6px] sm:left-4 sm:right-auto sm:mx-0 sm:p-5 ${
        isRumored ? 'border-t-2 border-t-brass' : 'border-t-2 border-t-line-strong'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2
            className={`font-display text-[20px] font-bold leading-tight tracking-[0.04em] ${
              isRumored ? 'text-brass' : 'text-ink'
            }`}
          >
            {isRumored ? `? ${heading}` : heading}
          </h2>
          <p className="font-ui mt-1 text-[13px] font-medium tabular-nums text-ink-muted">
            {metaParts.join(' · ')}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="btn-ghost shrink-0 p-1.5 text-ink-muted"
          aria-label="Fechar detalhes do hexágono"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="dossier-rule my-3.5" />

      <p className="max-w-[64ch] text-[14px] leading-relaxed text-ink-secondary">{body}</p>
    </aside>
  );
}
