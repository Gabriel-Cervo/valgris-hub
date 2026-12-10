import { useId, useRef, useState } from 'react';
import { Download, Plus, RotateCcw, Upload, X } from 'lucide-react';
import type { AtmospherePreset, HexMapData, HexTile } from '../../../types';
import { generateHexDisk } from '../hexMath';

interface MapManagerModalProps {
  map: HexMapData;
  onUpdateMeta: (patch: Partial<Pick<HexMapData, 'title' | 'subtitle' | 'hexScaleKm'>>) => void;
  onReplaceMap: (nextMap: HexMapData) => Promise<void>;
  onResetVosges: () => Promise<void>;
  onClose: () => void;
}

export function MapManagerModal({
  map,
  onUpdateMeta,
  onReplaceMap,
  onResetVosges,
  onClose,
}: MapManagerModalProps) {
  const baseId = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState(map.title);
  const [subtitle, setSubtitle] = useState(map.subtitle);
  const [scaleKm, setScaleKm] = useState(map.hexScaleKm);

  const [newTitle, setNewTitle] = useState('');
  const [newSubtitle, setNewSubtitle] = useState('Nova região da campanha');
  const [newRadius, setNewRadius] = useState(4);
  const [newScaleKm, setNewScaleKm] = useState(3);
  const [newAtmosphere, setNewAtmosphere] = useState<AtmospherePreset>('yule');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSaveMeta = () => {
    onUpdateMeta({
      title: title.trim() || map.title,
      subtitle: subtitle.trim(),
      hexScaleKm: Math.max(1, Number(scaleKm) || map.hexScaleKm),
    });
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(map, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${map.slug || 'mapa-hexcrawl'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as HexMapData;
      if (!parsed || !Array.isArray(parsed.hexes) || parsed.hexes.length === 0) {
        throw new Error('JSON inválido: falta a lista de hexágonos.');
      }
      setBusy(true);
      const normalized: HexMapData = {
        ...parsed,
        version: 1,
        slug: parsed.slug || file.name.replace(/\.json$/i, '') || map.slug,
        partyHex: parsed.partyHex ?? { q: 0, r: 0 },
        atmosphere:
          parsed.atmosphere === 'sunny' ||
          parsed.atmosphere === 'yule' ||
          parsed.atmosphere === 'twilight'
            ? parsed.atmosphere
            : 'yule',
      };
      await onReplaceMap(normalized);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao importar JSON.');
    } finally {
      setBusy(false);
      if (fileRef.current) {
        fileRef.current.value = '';
      }
    }
  };

  const handleReset = async () => {
    setBusy(true);
    setError(null);
    try {
      await onResetVosges();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao restaurar Vosges.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateBlank = async () => {
    if (!newTitle.trim()) {
      setError('Informe um título para o novo mapa.');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const slug = newTitle
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');

      const coords = generateHexDisk(newRadius);
      const hexes: HexTile[] = coords.map((c) => {
        const isCenter = c.q === 0 && c.r === 0;
        return {
          q: c.q,
          r: c.r,
          elevationMeters: isCenter ? 250 : 200,
          heightLevel: isCenter ? 2 : 1,
          baseTile: 'grass',
          baseRotation: 0,
          terrainFeature: isCenter ? null : 'trees_a_small',
          terrainRotation: Math.abs(c.q * 3 + c.r) % 6,
          poiModel: isCenter ? 'castle_blue' : null,
          poiRotation: 0,
          visibility: isCenter ? 'populated' : 'hidden',
          title: isCenter ? 'Base do grupo' : '',
          description: isCenter ? 'Ponto inicial da nova região.' : '',
        };
      });

      const created: HexMapData = {
        version: 1,
        slug: slug || 'novo-mapa',
        title: newTitle.trim(),
        subtitle: newSubtitle.trim() || 'França Medieval',
        hexScaleKm: newScaleKm,
        radius: newRadius,
        atmosphere: newAtmosphere,
        partyHex: { q: 0, r: 0 },
        hexes,
      };

      await onReplaceMap(created);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao criar mapa.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-[4px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="hexcrawl-manager-title"
        className="dossier-frame dossier-modal-surface animate-dossier-in max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-[3px] border-line-strong bg-surface p-5 sm:p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2
              id="hexcrawl-manager-title"
              className="font-display text-[24px] font-semibold leading-tight tracking-[-0.015em] text-ink"
            >
              Mapas e JSON do Hexcrawl
            </h2>
            <p className="mt-1 text-[13px] text-ink-muted">
              Ajuste os metadados da região, importe/exporte JSON ou restaure o relevo dos Vosges.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-ghost shrink-0 p-1.5 text-ink-muted"
            aria-label="Fechar gerenciador de mapas"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {error ? (
          <div
            role="alert"
            aria-live="polite"
            className="mt-4 rounded-[2px] border border-crimson-line bg-crimson-wash px-3 py-2 text-[13px] text-crimson-text"
          >
            {error}
          </div>
        ) : null}

        <div className="dossier-rule my-5" />

        {/* Seção 1: Mapa atual */}
        <section className="space-y-3.5">
          <h3 className="text-[15px] font-medium text-ink">Mapa atual</h3>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor={`${baseId}-title`} className="mb-1 block text-[13px] text-ink-muted">
                Título
              </label>
              <input
                id={`${baseId}-title`}
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onBlur={handleSaveMeta}
                className="dossier-input w-full px-3 py-2 text-[14px]"
                placeholder="Vosges do Norte…"
              />
            </div>
            <div>
              <label htmlFor={`${baseId}-sub`} className="mb-1 block text-[13px] text-ink-muted">
                Subtítulo
              </label>
              <input
                id={`${baseId}-sub`}
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                onBlur={handleSaveMeta}
                className="dossier-input w-full px-3 py-2 text-[14px]"
                placeholder="França Medieval · Séc. XIII…"
              />
            </div>
            <div>
              <label htmlFor={`${baseId}-scale`} className="mb-1 block text-[13px] text-ink-muted">
                Escala (km/hex)
              </label>
              <input
                id={`${baseId}-scale`}
                type="number"
                inputMode="numeric"
                min={1}
                max={50}
                value={scaleKm}
                onChange={(e) => setScaleKm(Math.max(1, Number(e.target.value)))}
                onBlur={handleSaveMeta}
                className="dossier-input w-full px-3 py-2 text-[14px] tabular-nums"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={busy}
              className="btn-primary inline-flex min-h-[38px] items-center gap-1.5 px-3.5 py-2 text-[13px] font-medium"
            >
              <Upload className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Importar JSON</span>
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportFile}
              className="hidden"
            />

            <button
              type="button"
              onClick={handleExport}
              className="btn-secondary inline-flex min-h-[38px] items-center gap-1.5 px-3 py-2 text-[13px] font-medium"
            >
              <Download className="h-3.5 w-3.5 shrink-0 text-brass" aria-hidden="true" />
              <span>Exportar JSON</span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              disabled={busy}
              className="btn-ghost inline-flex min-h-[38px] items-center gap-1.5 px-3 py-2 text-[13px] font-medium"
            >
              <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Restaurar Vosges</span>
            </button>
          </div>
        </section>

        <div className="dossier-rule my-5" />

        {/* Seção 2: Criar novo mapa */}
        <section className="space-y-3.5">
          <h3 className="text-[15px] font-medium text-ink">Criar novo mapa em branco</h3>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor={`${baseId}-new-title`}
                className="mb-1 block text-[13px] text-ink-muted"
              >
                Nome da região
              </label>
              <input
                id={`${baseId}-new-title`}
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Vale do Reno…"
                className="dossier-input w-full px-3 py-2 text-[14px]"
              />
            </div>
            <div>
              <label
                htmlFor={`${baseId}-new-sub`}
                className="mb-1 block text-[13px] text-ink-muted"
              >
                Campanha / Época
              </label>
              <input
                id={`${baseId}-new-sub`}
                type="text"
                value={newSubtitle}
                onChange={(e) => setNewSubtitle(e.target.value)}
                placeholder="França Medieval…"
                className="dossier-input w-full px-3 py-2 text-[14px]"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label
                htmlFor={`${baseId}-new-radius`}
                className="mb-1 block text-[13px] tabular-nums text-ink-muted"
              >
                Raio ({newRadius} anéis)
              </label>
              <input
                id={`${baseId}-new-radius`}
                type="number"
                inputMode="numeric"
                min={2}
                max={7}
                value={newRadius}
                onChange={(e) => setNewRadius(Math.min(7, Math.max(2, Number(e.target.value))))}
                className="dossier-input w-full px-3 py-2 text-[14px] tabular-nums"
              />
            </div>
            <div>
              <label
                htmlFor={`${baseId}-new-scale`}
                className="mb-1 block text-[13px] text-ink-muted"
              >
                Escala (km/hex)
              </label>
              <input
                id={`${baseId}-new-scale`}
                type="number"
                inputMode="numeric"
                min={1}
                max={50}
                value={newScaleKm}
                onChange={(e) => setNewScaleKm(Math.max(1, Number(e.target.value)))}
                className="dossier-input w-full px-3 py-2 text-[14px] tabular-nums"
              />
            </div>
            <div>
              <label
                htmlFor={`${baseId}-new-atmo`}
                className="mb-1 block text-[13px] text-ink-muted"
              >
                Atmosfera
              </label>
              <select
                id={`${baseId}-new-atmo`}
                value={newAtmosphere}
                onChange={(e) => setNewAtmosphere(e.target.value as AtmospherePreset)}
                className="dossier-input w-full px-3 py-2 text-[14px]"
              >
                <option value="sunny">Sol</option>
                <option value="yule">Yule</option>
                <option value="twilight">Crepúsculo</option>
              </select>
            </div>
          </div>

          <div className="pt-1">
            <button
              type="button"
              onClick={handleCreateBlank}
              disabled={busy}
              className="btn-secondary inline-flex min-h-[38px] items-center gap-1.5 px-4 py-2 text-[13px] font-medium"
            >
              <Plus className="h-3.5 w-3.5 shrink-0 text-crimson-text" aria-hidden="true" />
              <span>Criar mapa novo</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
