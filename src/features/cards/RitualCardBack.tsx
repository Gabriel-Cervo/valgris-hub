import React, { useId } from 'react';
import type {
  CardBackVariant,
  ElementType,
  IllustratedElement,
} from '../../types/cards';
import { ELEMENT_PALETTES } from './palettes';

export type BackStyleChoice = CardBackVariant | 'heraldic';
export type ElementBackStyles = Partial<Record<ElementType, BackStyleChoice>>;

const ILLUSTRATED_SET = new Set<string>([
  'sangue',
  'morte',
  'conhecimento',
  'energia',
]);

export function isIllustratedElement(el: ElementType): el is IllustratedElement {
  return ILLUSTRATED_SET.has(el);
}

export function getCardBackAssetUrl(
  elemento: IllustratedElement,
  variant: CardBackVariant = 1
): string {
  const base =
    (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL || '/';
  const normalized = base.endsWith('/') ? base : `${base}/`;
  return `${normalized}assets/card-backs/${elemento}-${variant}.png`;
}

/** Mesma arte em WebP (cerca de metade do peso), gerada por `npm run optimize:images`. */
export function getCardBackWebpUrl(elemento: IllustratedElement, variant: CardBackVariant = 1): string {
  return getCardBackAssetUrl(elemento, variant).replace(/\.png$/, '.webp');
}

interface RitualCardBackProps {
  elemento: ElementType;
  variant?: BackStyleChoice;
  customImageUrl?: string;
  label?: string;
}

/**
 * Grimoire / Copperplate elemental card backs for Valgris Press.
 * Uses transparent extracted concept art for Sangue, Morte, Conhecimento,
 * and Energia (Arte 1 & Arte 2) over tinted cotton-parchment plates,
 * plus engraved SVG Medo/Mundano plates and optional dark Heraldic SVG mode.
 */
export const RitualCardBack: React.FC<RitualCardBackProps> = ({
  elemento,
  variant = 1,
  customImageUrl,
  label,
}) => {
  const uid = useId().replace(/:/g, '');
  const palette = ELEMENT_PALETTES[elemento];
  const caption = (label ?? palette.label).toUpperCase();

  if (customImageUrl) {
    return (
      <div
        className="w-full h-full relative overflow-hidden"
        style={{ backgroundColor: palette.backPlateEdge }}
      >
        <img
          src={customImageUrl}
          alt={`Verso ${palette.label}`}
          className="w-full h-full object-cover block"
        />
      </div>
    );
  }

  // Dark Heraldic SVG option (user-selectable in Ateliê)
  if (variant === 'heraldic') {
    return (
      <div
        className="w-full h-full relative flex flex-col items-center justify-center overflow-hidden select-none"
        style={{
          backgroundColor: palette.backBg,
          backgroundImage: `radial-gradient(ellipse at 50% 45%, ${palette.backGlow} 0%, ${palette.backBg} 78%)`,
          color: palette.backHighlight,
        }}
      >
        <div
          className="absolute inset-[3mm] rounded-[0.8mm] pointer-events-none"
          style={{ border: `0.7px solid ${palette.backLine}80` }}
        />
        <div
          className="absolute inset-[4.4mm] rounded-[0.5mm] pointer-events-none"
          style={{ border: `0.5px solid ${palette.backLine}48` }}
        />
        <svg
          width="52"
          height="52"
          viewBox="0 0 64 64"
          fill="none"
          className="mb-2.5 opacity-95"
        >
          <circle
            cx="32"
            cy="32"
            r="26"
            stroke={palette.backLine}
            strokeWidth="0.9"
            strokeOpacity="0.55"
          />
          <circle
            cx="32"
            cy="32"
            r="20"
            stroke={palette.backLine}
            strokeWidth="0.6"
            strokeDasharray="3 3"
            strokeOpacity="0.5"
          />
          <polygon
            points="32,6 38,26 58,32 38,38 32,58 26,38 6,32 26,26"
            stroke={palette.backLine}
            strokeWidth="1.25"
            fill={`${palette.backLine}24`}
          />
          <circle
            cx="32"
            cy="32"
            r="7.5"
            stroke={palette.backHighlight}
            strokeWidth="1.15"
          />
          <circle cx="32" cy="32" r="2.4" fill={palette.backHighlight} />
        </svg>
        <div
          className="font-display font-bold uppercase tracking-[0.22em] text-[10px] text-center px-2"
          style={{ color: palette.backHighlight }}
        >
          {caption}
        </div>
        <div
          className="font-serif italic text-[8px] mt-1 opacity-80 text-center px-3"
          style={{ color: palette.backLine }}
        >
          {palette.motto}
        </div>
      </div>
    );
  }

  const illustrated = isIllustratedElement(elemento);
  const artSrc = illustrated ? getCardBackAssetUrl(elemento, variant) : null;
  const artWebp = illustrated ? getCardBackWebpUrl(elemento, variant) : null;

  return (
    <div
      className="w-full h-full relative overflow-hidden select-none"
      style={{
        backgroundColor: palette.backPlateEdge,
        backgroundImage: `radial-gradient(ellipse at 50% 44%, ${palette.backPlateBg} 0%, ${palette.backPlateBg} 52%, ${palette.backPlateEdge} 100%)`,
      }}
    >
      {/* Subtle archival parchment cross-hatch grain */}
      <svg
        aria-hidden="true"
        className="absolute inset-0 w-full h-full pointer-events-none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern
            id={`grain-${uid}`}
            width="14"
            height="14"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M0 7 L7 0 L14 7 L7 14 Z"
              fill="none"
              stroke={palette.backPlateFrame}
              strokeOpacity="0.065"
              strokeWidth="0.6"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#grain-${uid})`} />
      </svg>

      {/* Clean double editorial frame */}
      <div
        className="absolute pointer-events-none"
        style={{
          top: '5.5%',
          left: '6.8%',
          right: '6.8%',
          bottom: '13.5%',
          border: `1.25px solid ${palette.backPlateFrame}`,
          opacity: 0.72,
        }}
      >
        <div
          className="absolute inset-[2.6px]"
          style={{
            border: `0.65px solid ${palette.backPlateFrame}`,
            opacity: 0.55,
          }}
        />
        {(
          [
            { top: '-2.5px', left: '-2.5px' },
            { top: '-2.5px', right: '-2.5px' },
            { bottom: '-2.5px', left: '-2.5px' },
            { bottom: '-2.5px', right: '-2.5px' },
          ] as React.CSSProperties[]
        ).map((pos, idx) => (
          <span
            key={idx}
            className="absolute w-[4.5px] h-[4.5px] rotate-45"
            style={{
              ...pos,
              backgroundColor: palette.backPlateFrame,
            }}
          />
        ))}
      </div>

      {/* Central Artwork Stage */}
      <div
        className="absolute flex items-center justify-center pointer-events-none"
        style={{
          top: '8%',
          left: '9.5%',
          right: '9.5%',
          bottom: '16%',
        }}
      >
        {artSrc ? (
          <picture className="contents">
            {artWebp ? <source srcSet={artWebp} type="image/webp" /> : null}
            <img
              src={artSrc}
              alt={`Verso ${palette.label} (Arte ${variant})`}
              width={551}
              height={700}
              decoding="async"
              draggable={false}
              className="w-full h-full object-contain block"
              style={{
                mixBlendMode: 'multiply',
              }}
            />
          </picture>
        ) : elemento === 'medo' ? (
          <MedoEngravedArtwork uid={uid} />
        ) : (
          <MundanoEngravedArtwork />
        )}
      </div>

      {/* Dedicated bottom inscription band */}
      <div
        className="absolute flex items-center justify-center pointer-events-none"
        style={{
          left: '6.8%',
          right: '6.8%',
          bottom: '2.6%',
          height: '9.4%',
        }}
      >
        <svg
          viewBox="0 0 260 32"
          preserveAspectRatio="xMidYMid meet"
          className="w-full h-full block"
          xmlns="http://www.w3.org/2000/svg"
        >
          <text
            x="130"
            y="21"
            textAnchor="middle"
            fill={palette.backPlateInk}
            fillOpacity="0.9"
            fontSize={caption.length > 14 ? '12.5' : '14'}
            letterSpacing={caption.length > 14 ? '3.4' : '4.6'}
            fontFamily="Cormorant Garamond, Georgia, serif"
            fontWeight="700"
          >
            {`◆  ${caption}  ◆`}
          </text>
        </svg>
      </div>
    </div>
  );
};

const MedoEngravedArtwork: React.FC<{ uid: string }> = ({ uid }) => (
  <svg
    viewBox="0 0 220 340"
    preserveAspectRatio="xMidYMid meet"
    className="w-full h-full block"
    xmlns="http://www.w3.org/2000/svg"
  >
    <defs>
      <radialGradient id={`medo-halo-${uid}`} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#142A3A" stopOpacity="0.22" />
        <stop offset="68%" stopColor="#2A495E" stopOpacity="0.06" />
        <stop offset="100%" stopColor="#2A495E" stopOpacity="0" />
      </radialGradient>
    </defs>

    {Array.from({ length: 24 }).map((_, i) => {
      const angle = (i * Math.PI * 2) / 24;
      const x1 = 110 + Math.cos(angle) * 34;
      const y1 = 170 + Math.sin(angle) * 58;
      const x2 = 110 + Math.cos(angle) * 102;
      const y2 = 170 + Math.sin(angle) * 158;
      return (
        <line
          key={i}
          x1={x1}
          y1={y1}
          x2={x2}
          y2={y2}
          stroke="#1C374A"
          strokeOpacity={i % 2 === 0 ? 0.36 : 0.16}
          strokeWidth={i % 3 === 0 ? 1.15 : 0.65}
        />
      );
    })}

    <g fill="none" stroke="#162D3D" strokeWidth="1.5" strokeOpacity="0.72">
      <path d="M22 28 L94 28 L94 44 L34 44 L34 108" />
      <path d="M198 28 L126 28 L126 44 L186 44 L186 108" />
      <path d="M22 312 L94 312 L94 296 L34 296 L34 232" />
      <path d="M198 312 L126 312 L126 296 L186 296 L186 232" />
    </g>

    <circle cx="110" cy="170" r="88" fill={`url(#medo-halo-${uid})`} />

    <g fill="none" stroke="#10202B">
      <polygon
        points="110,64 174,114 174,226 110,276 46,226 46,114"
        strokeWidth="2"
        strokeOpacity="0.88"
      />
      <polygon
        points="110,82 160,122 160,218 110,258 60,218 60,122"
        strokeWidth="1.1"
        strokeOpacity="0.52"
        strokeDasharray="6 4"
      />
    </g>

    <path
      d="M110 92 C136 132, 136 208, 110 248 C84 208, 84 132, 110 92 Z"
      fill="#0B1822"
      stroke="#10202B"
      strokeWidth="2"
    />
    <path
      d="M110 114 C121 142, 121 198, 110 226 C99 198, 99 142, 110 114 Z"
      fill="none"
      stroke="#DCEBF4"
      strokeWidth="1.15"
      strokeOpacity="0.85"
    />
    <line
      x1="110"
      y1="44"
      x2="110"
      y2="296"
      stroke="#10202B"
      strokeWidth="1.2"
      strokeOpacity="0.72"
    />
    <line
      x1="36"
      y1="170"
      x2="184"
      y2="170"
      stroke="#10202B"
      strokeWidth="0.9"
      strokeOpacity="0.45"
    />
    <circle cx="110" cy="170" r="3.4" fill="#EDF5FA" stroke="#0B1822" strokeWidth="1" />
  </svg>
);

const MundanoEngravedArtwork: React.FC = () => (
  <svg
    viewBox="0 0 220 340"
    preserveAspectRatio="xMidYMid meet"
    className="w-full h-full block"
    xmlns="http://www.w3.org/2000/svg"
  >
    <g fill="none" stroke="#5A401A">
      <line x1="110" y1="36" x2="110" y2="304" strokeOpacity="0.34" strokeWidth="1" />
      <line x1="28" y1="170" x2="192" y2="170" strokeOpacity="0.34" strokeWidth="1" />
      <circle cx="110" cy="170" r="72" strokeWidth="1.8" strokeOpacity="0.82" />
      <circle
        cx="110"
        cy="170"
        r="59"
        strokeWidth="1"
        strokeDasharray="3.5 3.5"
        strokeOpacity="0.6"
      />
      <polygon
        points="110,82 125,155 198,170 125,185 110,258 95,185 22,170 95,155"
        fill="#8A6329"
        fillOpacity="0.16"
        stroke="#3A2812"
        strokeWidth="1.5"
      />
      <polygon
        points="110,108 119,161 172,170 119,179 110,232 101,179 48,170 101,161"
        fill="#3A2812"
        fillOpacity="0.82"
      />
      <circle cx="110" cy="170" r="8" fill="#F6F1E6" stroke="#3A2812" strokeWidth="1.8" />
      <circle cx="110" cy="170" r="2.6" fill="#3A2812" />
    </g>
  </svg>
);
