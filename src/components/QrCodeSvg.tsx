import React, { useMemo } from 'react';
import { buildQrSvgPath, encodeQrMatrix } from '../lib/qr-svg';

export interface QrCodeSvgProps {
  value: string;
  size?: number;
  label?: string;
  /** Cor dos módulos (padrão A3: tinta escura sobre papel claro para leitura confiável por câmera). */
  fgColor?: string;
  bgColor?: string;
  className?: string;
}

/** QR Code 100% local em SVG, com alto contraste e borda reta (paleta A3). */
export const QrCodeSvg: React.FC<QrCodeSvgProps> = ({
  value,
  size = 160,
  label = 'Código QR',
  fgColor = '#14110f',
  bgColor = '#eee4d2',
  className = '',
}) => {
  const svg = useMemo(() => {
    try {
      const matrix = encodeQrMatrix(value);
      return buildQrSvgPath(matrix, 2);
    } catch {
      return null;
    }
  }, [value]);

  if (!svg) return null;

  return (
    <svg
      role="img"
      aria-label={label}
      width={size}
      height={size}
      viewBox={`0 0 ${svg.viewBoxSize} ${svg.viewBoxSize}`}
      shapeRendering="crispEdges"
      className={className}
    >
      <rect width={svg.viewBoxSize} height={svg.viewBoxSize} fill={bgColor} />
      <path d={svg.path} fill={fgColor} />
    </svg>
  );
};
