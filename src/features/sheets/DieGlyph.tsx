import React from 'react';
import type { DieStep } from '../../types';

interface DieGlyphProps {
  step: DieStep;
  size?: number;
  className?: string;
  strokeColor?: string;
}

/**
 * Silhuetas geométricas gravadas (traço fino 1.4px, estilo dossiê OP2) para cada dado.
 */
export const DieGlyph: React.FC<DieGlyphProps> = ({
  step,
  size = 24,
  className = '',
  strokeColor = 'currentColor',
}) => {
  switch (step) {
    case 'd4':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 28 28"
          fill="none"
          aria-hidden="true"
          className={`shrink-0 ${className}`}
        >
          <path
            d="M14 3.5L24.5 22.5H3.5L14 3.5Z"
            stroke={strokeColor}
            strokeWidth="1.4"
            strokeLinejoin="miter"
          />
          <path d="M14 3.5V22.5" stroke={strokeColor} strokeWidth="0.9" strokeOpacity="0.4" />
        </svg>
      );
    case 'd6':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 28 28"
          fill="none"
          aria-hidden="true"
          className={`shrink-0 ${className}`}
        >
          <rect
            x="4.5"
            y="4.5"
            width="19"
            height="19"
            rx="1.5"
            stroke={strokeColor}
            strokeWidth="1.4"
          />
          <circle cx="10" cy="10" r="1.2" fill={strokeColor} fillOpacity="0.55" />
          <circle cx="18" cy="18" r="1.2" fill={strokeColor} fillOpacity="0.55" />
        </svg>
      );
    case 'd8':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 28 28"
          fill="none"
          aria-hidden="true"
          className={`shrink-0 ${className}`}
        >
          <path
            d="M14 2.8L24.5 14L14 25.2L3.5 14L14 2.8Z"
            stroke={strokeColor}
            strokeWidth="1.4"
            strokeLinejoin="miter"
          />
          <path d="M3.5 14H24.5" stroke={strokeColor} strokeWidth="0.9" strokeOpacity="0.4" />
        </svg>
      );
    case 'd10':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 28 28"
          fill="none"
          aria-hidden="true"
          className={`shrink-0 ${className}`}
        >
          <path
            d="M14 2.5L24 12.2L14 25.5L4 12.2L14 2.5Z"
            stroke={strokeColor}
            strokeWidth="1.4"
            strokeLinejoin="miter"
          />
          <path
            d="M4 12.2L14 15.8L24 12.2"
            stroke={strokeColor}
            strokeWidth="0.9"
            strokeOpacity="0.4"
          />
        </svg>
      );
    case 'd12':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 28 28"
          fill="none"
          aria-hidden="true"
          className={`shrink-0 ${className}`}
        >
          <path
            d="M14 2.5L23.5 9.4L19.9 20.6L8.1 20.6L4.5 9.4L14 2.5Z"
            stroke={strokeColor}
            strokeWidth="1.4"
            strokeLinejoin="miter"
          />
          <path
            d="M14 7.5L18.8 11L17 16.7H11L9.2 11L14 7.5Z"
            stroke={strokeColor}
            strokeWidth="0.9"
            strokeOpacity="0.4"
          />
        </svg>
      );
    case 'd20':
    default:
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 28 28"
          fill="none"
          aria-hidden="true"
          className={`shrink-0 ${className}`}
        >
          <path
            d="M14 2.5L24.2 8.4V19.6L14 25.5L3.8 19.6V8.4L14 2.5Z"
            stroke={strokeColor}
            strokeWidth="1.4"
            strokeLinejoin="miter"
          />
          <path
            d="M14 6.5L21 18.2H7L14 6.5Z"
            stroke={strokeColor}
            strokeWidth="0.9"
            strokeOpacity="0.4"
          />
        </svg>
      );
  }
};
