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
      className={`zine-drop z-panel absolute bottom-4 left-4 right-4 z-20 mx-auto max-w-md border-z-paper bg-z-black p-4 sm:left-4 sm:right-auto sm:mx-0 sm:p-5 ${
        isRumored ? 'shadow-[6px_6px_0_#ff2fa0]' : 'shadow-[6px_6px_0_#ffe600]'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          {isRumored ? (
            <span className="z-tag z-tag--pink mb-1.5 text-[13px]">Rumor local</span>
          ) : null}
          <h2 className="font-gothic text-[28px] leading-none text-z-paper">
            {isRumored ? `? ${heading}` : heading}
          </h2>
          <p className="mt-1.5 text-[13px] tabular-nums text-z-ink3">
            {metaParts.join(' · ')}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="z-btn-ghost flex h-8 w-8 shrink-0 items-center justify-center p-0"
          aria-label="Fechar detalhes do hexágono"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="my-3.5 border-t-[3px] border-z-rule" />

      <p className="max-w-[64ch] text-[14px] leading-relaxed text-z-ink2">{body}</p>
    </aside>
  );
}
