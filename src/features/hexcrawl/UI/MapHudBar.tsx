import { CloudMoon, FolderOpen, Snowflake, Sun, Tag } from 'lucide-react';
import type { AtmospherePreset, HexMapData } from '../../../types';

interface MapHudBarProps {
  map: HexMapData;
  isGmView: boolean;
  showLabels: boolean;
  saving: boolean;
  onToggleLabels: () => void;
  onChangeAtmosphere: (preset: AtmospherePreset) => void;
  onOpenManager: () => void;
}

const ATMOSPHERE_OPTIONS: Array<{
  id: AtmospherePreset;
  label: string;
  icon: typeof Sun;
}> = [
  { id: 'sunny', label: 'Sol', icon: Sun },
  { id: 'yule', label: 'Yule', icon: Snowflake },
  { id: 'twilight', label: 'Crepúsculo', icon: CloudMoon },
];

export function MapHudBar({
  map,
  isGmView,
  showLabels,
  saving,
  onToggleLabels,
  onChangeAtmosphere,
  onOpenManager,
}: MapHudBarProps) {
  const subtitleParts = [map.subtitle, `${map.hexScaleKm} km/hex`];

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-2 p-3 sm:p-4">
      {/* Placa cartográfica de título */}
      <div className="dossier-frame pointer-events-auto min-w-0 max-w-[58vw] rounded-[2px] border-line-strong bg-void/90 px-3.5 py-2 backdrop-blur-[6px] sm:max-w-md xl:max-w-lg">
        <div className="flex items-baseline justify-between gap-3">
          <h1 className="min-w-0 truncate font-display text-[18px] font-semibold leading-tight tracking-[-0.015em] text-ink sm:text-[20px]">
            {map.title}
          </h1>
          {isGmView && saving ? (
            <span
              role="status"
              aria-live="polite"
              className="shrink-0 text-[13px] font-medium text-brass"
            >
              Salvando…
            </span>
          ) : null}
        </div>
        <p className="mt-0.5 truncate text-[13px] tabular-nums text-ink-muted">
          {subtitleParts.join(' · ')}
        </p>
      </div>

      {/* Faixa contínua de controles cartográficos (sem pílulas arredondadas) */}
      <div className="pointer-events-auto flex shrink-0 items-stretch divide-x divide-line rounded-[2px] border border-line-strong bg-void/90 backdrop-blur-[6px]">
        {/* Atmosfera — somente DM fora da prévia */}
        {isGmView ? (
          <div
            className="flex items-stretch divide-x divide-line"
            role="group"
            aria-label="Atmosfera do mapa"
          >
            {ATMOSPHERE_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const active = map.atmosphere === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeAtmosphere(opt.id)}
                  className={`relative inline-flex min-h-[40px] items-center gap-1.5 px-2.5 text-[13px] font-medium sm:min-h-[36px] ${
                    active
                      ? 'bg-crimson-wash text-ink'
                      : 'text-ink-muted hover:bg-surface-hover/70 hover:text-ink'
                  }`}
                  title={`Atmosfera: ${opt.label}`}
                  aria-label={`Atmosfera: ${opt.label}`}
                  aria-pressed={active}
                >
                  <Icon
                    className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-crimson-text' : ''}`}
                    aria-hidden="true"
                  />
                  <span className="hidden xl:inline">{opt.label}</span>
                  {active ? (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-crimson"
                    />
                  ) : null}
                </button>
              );
            })}
          </div>
        ) : null}

        {/* Alternar nomes dos locais */}
        <button
          type="button"
          onClick={onToggleLabels}
          className={`relative inline-flex min-h-[40px] items-center gap-1.5 px-3 text-[13px] font-medium sm:min-h-[36px] ${
            showLabels
              ? 'bg-surface/75 text-ink'
              : 'text-ink-muted hover:bg-surface-hover/70 hover:text-ink'
          }`}
          title="Mostrar ou ocultar nomes dos locais"
          aria-label="Mostrar ou ocultar nomes dos locais"
          aria-pressed={showLabels}
        >
          <Tag
            className={`h-3.5 w-3.5 shrink-0 ${showLabels ? 'text-brass' : ''}`}
            aria-hidden="true"
          />
          <span className="hidden lg:inline">Nomes</span>
          {showLabels ? (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-brass"
            />
          ) : null}
        </button>

        {/* Gerenciar mapas e JSON — somente DM */}
        {isGmView ? (
          <button
            type="button"
            onClick={onOpenManager}
            data-pressable=""
            className="inline-flex min-h-[40px] items-center gap-1.5 px-3 text-[13px] font-medium text-ink-secondary hover:bg-surface-hover/75 hover:text-ink sm:min-h-[36px]"
            title="Importar/Exportar JSON, Restaurar Vosges ou criar novo mapa"
            aria-label="Gerenciar mapas e JSON"
          >
            <FolderOpen className="h-3.5 w-3.5 shrink-0 text-brass" aria-hidden="true" />
            <span className="hidden sm:inline">Mapas e JSON</span>
          </button>
        ) : null}
      </div>
    </div>
  );
}
