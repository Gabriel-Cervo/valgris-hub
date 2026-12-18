import { useMemo } from 'react';
import { Line } from '@react-three/drei';
import type { AxialCoord, HexTile } from '../../../types';
import { heightLevelToY, hexToWorld } from '../hexMath';

interface PartyTrailProps {
  trail?: AxialCoord[];
  hexes: HexTile[];
  isGmView: boolean;
}

/** Linha tracejada âmbar (paleta A3) marcando o rastro recente da jornada no mapa 3D. */
export function PartyTrail({ trail, hexes, isGmView }: PartyTrailProps) {
  const points = useMemo(() => {
    if (!trail || trail.length < 2) return [];
    const byKey = new Map(hexes.map((h) => [`${h.q},${h.r}`, h]));
    const pts: [number, number, number][] = [];
    for (const coord of trail) {
      const hex = byKey.get(`${coord.q},${coord.r}`);
      if (!isGmView && hex?.visibility === 'hidden') continue;
      const { x, z } = hexToWorld(coord.q, coord.r);
      const y = (hex ? heightLevelToY(hex.heightLevel) : 0) + 0.28;
      pts.push([x, y, z]);
    }
    return pts;
  }, [trail, hexes, isGmView]);

  if (points.length < 2) return null;

  return (
    <Line
      points={points}
      color="#e8b83c"
      lineWidth={2.5}
      dashed
      dashSize={0.35}
      gapSize={0.22}
    />
  );
}
