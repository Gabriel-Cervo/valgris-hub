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
      {/* Placa cartográfica Zine: bloco amarelo torto */}
      <div className="pointer-events-auto min-w-0 max-w-[58vw] -rotate-[1.5deg] bg-z-app px-3.5 py-2 text-z-black shadow-[5px_5px_0_var(--z-black)] sm:max-w-md xl:max-w-lg">
        <div className="flex items-baseline justify-between gap-3">
          <h1 className="line-clamp-2 min-w-0 font-gothic text-[20px] leading-[1.05] text-z-black sm:truncate sm:text-[30px] sm:leading-none">
            {map.title.toLowerCase()}
          </h1>
          {isGmView && saving ? (
            <span
              role="status"
              aria-live="polite"
              className="shrink-0 font-anton text-[13px] text-z-black"
            >
              Salvando…
            </span>
          ) : null}
        </div>
        <p className="mt-1 truncate text-[13px] tabular-nums text-z-black">
          {subtitleParts.join(' · ')}
        </p>
      </div>

      {/* Faixa de controles cartográficos Zine */}
      <div className="pointer-events-auto flex shrink-0 items-center gap-1.5 border-[3px] border-z-rule bg-z-black p-1.5">
        {/* Atmosfera — somente DM fora da prévia */}
        {isGmView ? (
          <div
            className="inline-flex items-center"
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
                  className={`z-btn -ml-[2px] first:ml-0 min-h-[40px] px-2.5 text-[14px] sm:min-h-[34px] ${
                    active ? 'is-active' : ''
                  }`}
                  title={`Atmosfera: ${opt.label}`}
                  aria-label={`Atmosfera: ${opt.label}`}
                  aria-pressed={active}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="hidden xl:inline">{opt.label}</span>
                </button>
              );
            })}
          </div>
        ) : null}

        {/* Alternar nomes dos locais */}
        <button
          type="button"
          onClick={onToggleLabels}
          className={`z-btn min-h-[40px] px-3 text-[14px] sm:min-h-[34px] ${
            showLabels ? 'is-active' : ''
          }`}
          title="Mostrar ou ocultar nomes dos locais"
          aria-label="Mostrar ou ocultar nomes dos locais"
          aria-pressed={showLabels}
        >
          <Tag className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="hidden lg:inline">Nomes</span>
        </button>

        {/* Gerenciar mapas e JSON — somente DM */}
        {isGmView ? (
          <button
            type="button"
            onClick={onOpenManager}
            data-pressable=""
            className="z-btn min-h-[40px] px-3 text-[14px] sm:min-h-[34px]"
            title="Importar/Exportar JSON, Restaurar Vosges ou criar novo mapa"
            aria-label="Gerenciar mapas e JSON"
          >
            <FolderOpen className="h-3.5 w-3.5 shrink-0 text-z-app" aria-hidden="true" />
            <span className="hidden sm:inline">Mapas e JSON</span>
          </button>
        ) : null}
      </div>
    </div>
  );
}
