import React, { useState } from 'react';
import { ChevronDown, ChevronUp, ImagePlus, RotateCcw } from 'lucide-react';
import type { ElementType, IllustratedElement } from '../../types/cards';
import { ELEMENT_PALETTES } from './palettes';
import {
  RitualCardBack,
  isIllustratedElement,
  type BackStyleChoice,
  type ElementBackStyles,
} from './RitualCardBack';

const RITUAL_ELEMENTS: ElementType[] = [
  'sangue',
  'morte',
  'conhecimento',
  'energia',
  'medo',
];

const ILLUSTRATED_ELEMENTS: IllustratedElement[] = [
  'sangue',
  'morte',
  'conhecimento',
  'energia',
];

interface RitualBackCustomizerProps {
  customBacks: Partial<Record<ElementType, string>>;
  variants: ElementBackStyles;
  onSetCustomBack: (el: ElementType, dataUrl: string | undefined) => void;
  onSetVariant: (el: ElementType, variant: BackStyleChoice) => void;
  onSetAllVariants: (variant: BackStyleChoice) => void;
}

export const RitualBackCustomizer: React.FC<RitualBackCustomizerProps> = ({
  customBacks,
  variants,
  onSetCustomBack,
  onSetVariant,
  onSetAllVariants,
}) => {
  const [expanded, setExpanded] = useState(false);

  const customCount = RITUAL_ELEMENTS.filter((el) => Boolean(customBacks[el])).length;

  const allVariant1 = ILLUSTRATED_ELEMENTS.every((el) => (variants[el] ?? 1) === 1);
  const allVariant2 = ILLUSTRATED_ELEMENTS.every((el) => (variants[el] ?? 1) === 2);
  const allHeraldic = RITUAL_ELEMENTS.every((el) => variants[el] === 'heraldic');

  const handleUpload = (el: ElementType, file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onSetCustomBack(el, reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const globalOptions: Array<{ id: BackStyleChoice; label: string; title: string }> = [
    {
      id: 1,
      label: 'Arte 1',
      title: 'Arte 1 — Ilustrações conceituais originais dos 4 elementos',
    },
    {
      id: 2,
      label: 'Arte 2',
      title: 'Arte 2 — Brasões e sigilos elementais alternativos',
    },
    {
      id: 'heraldic',
      label: 'Heráldico SVG',
      title: 'Verso heráldico vetorial escuro com filigrana elemental',
    },
  ];

  return (
    <div className="no-print dossier-surface mb-3">
      <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="flex items-center gap-1.5 shrink-0">
            {RITUAL_ELEMENTS.map((el) => {
              const palette = ELEMENT_PALETTES[el];
              const hasCustom = Boolean(customBacks[el]);
              const v = variants[el] ?? 1;
              return (
                <div
                  key={el}
                  title={`Verso de ${palette.label}${
                    hasCustom
                      ? ' (imagem personalizada)'
                      : v === 'heraldic'
                        ? ' (Heráldico SVG)'
                        : isIllustratedElement(el)
                          ? ` (Arte ${v})`
                          : ' (gravura padrão)'
                  }`}
                  className={`relative w-[22px] h-[36px] rounded-[2px] overflow-hidden border ${
                    hasCustom ? 'border-brass' : 'border-line'
                  }`}
                >
                  <RitualCardBack
                    elemento={el}
                    variant={v}
                    customImageUrl={customBacks[el]}
                  />
                </div>
              );
            })}
          </div>
          <div className="min-w-0">
            <h3 className="font-display font-semibold text-[18px] text-ink leading-tight truncate">
              Versos elementais
            </h3>
            <p className="text-[13px] text-ink-muted truncate hidden sm:block">
              Sangue · Morte · Conhecimento · Energia · Medo
              {!allVariant1 && !allVariant2 && !allHeraldic ? ' · Misto' : ''}
              {customCount > 0 ? ` · ${customCount} upload` : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div
            role="group"
            aria-label="Estilo global dos versos elementais"
            className="inline-flex rounded-[2px] border border-line divide-x divide-line bg-void"
          >
            {globalOptions.map((opt) => {
              const active =
                opt.id === 1
                  ? allVariant1
                  : opt.id === 2
                    ? allVariant2
                    : allHeraldic;
              return (
                <button
                  key={String(opt.id)}
                  type="button"
                  title={opt.title}
                  onClick={() => onSetAllVariants(opt.id)}
                  className={`px-2.5 py-1.5 text-[13px] font-medium whitespace-nowrap ${
                    active
                      ? 'bg-crimson-wash text-ink'
                      : 'text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            className="btn-secondary shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 text-[13px] font-medium whitespace-nowrap"
          >
            <ImagePlus size={14} aria-hidden="true" className="text-ink-muted" />
            <span>Personalizar</span>
            {expanded ? (
              <ChevronUp size={14} aria-hidden="true" />
            ) : (
              <ChevronDown size={14} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="px-4 pb-4 pt-3 border-t border-line-subtle grid grid-cols-2 sm:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-line-subtle">
          {RITUAL_ELEMENTS.map((el) => {
            const palette = ELEMENT_PALETTES[el];
            const hasCustom = Boolean(customBacks[el]);
            const v = variants[el] ?? 1;
            const supportsVariants = isIllustratedElement(el);

            return (
              <div
                key={el}
                className="flex flex-col items-center gap-2 py-2.5 sm:px-3"
              >
                <div className="w-[54px] h-[92px] rounded-[2px] overflow-hidden border border-line">
                  <RitualCardBack
                    elemento={el}
                    variant={v}
                    customImageUrl={customBacks[el]}
                  />
                </div>
                <div className="text-[14px] font-display font-semibold text-ink">
                  {palette.label}
                </div>

                <div
                  className={`inline-flex rounded-[2px] border border-line divide-x divide-line bg-void ${
                    hasCustom ? 'opacity-45' : ''
                  }`}
                >
                  {supportsVariants ? (
                    ([1, 2, 'heraldic'] as BackStyleChoice[]).map((opt) => {
                      const active = !hasCustom && v === opt;
                      return (
                        <button
                          key={String(opt)}
                          type="button"
                          onClick={() => onSetVariant(el, opt)}
                          className={`px-2 py-1 text-[13px] font-medium ${
                            active
                              ? 'bg-crimson-wash text-ink'
                              : 'text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink'
                          }`}
                        >
                          {opt === 'heraldic' ? 'SVG' : `A${opt}`}
                        </button>
                      );
                    })
                  ) : (
                    ([1, 'heraldic'] as BackStyleChoice[]).map((opt) => {
                      const active = !hasCustom && v === opt;
                      return (
                        <button
                          key={String(opt)}
                          type="button"
                          onClick={() => onSetVariant(el, opt)}
                          className={`px-2 py-1 text-[13px] font-medium ${
                            active
                              ? 'bg-crimson-wash text-ink'
                              : 'text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink'
                          }`}
                        >
                          {opt === 'heraldic' ? 'SVG' : 'Gravura'}
                        </button>
                      );
                    })
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <label className="cursor-pointer inline-flex items-center gap-1.5 px-2.5 py-1 text-[13px] font-medium btn-secondary">
                    <ImagePlus size={13} aria-hidden="true" />
                    <span>{hasCustom ? 'Trocar' : 'Upload'}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(e) => handleUpload(el, e.target.files?.[0])}
                    />
                  </label>
                  {hasCustom && (
                    <button
                      type="button"
                      title="Restaurar arte padrão"
                      aria-label={`Restaurar arte padrão de ${palette.label}`}
                      onClick={() => onSetCustomBack(el, undefined)}
                      className="p-1.5 rounded-[2px] border border-crimson-line bg-crimson-wash text-crimson-text"
                    >
                      <RotateCcw size={13} aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
