import React, { useState } from 'react';
import { Compass, FilePlus2, Save, Swords, Trash2 } from 'lucide-react';
import type { DmState, SavedScene } from '../../../types';
import { blankScene, isSceneDirty, loadScene, saveScene } from '../dm-utils';

interface ScenePrepBarProps {
  dm: DmState;
  onUpdateDm: (updater: (prev: DmState) => DmState) => void;
}

/**
 * Cenas preparadas antes da sessão: monta a cena (oponentes, desafios, notas), salva,
 * começa outra em branco; na mesa, um clique carrega a cena pronta.
 */
export const ScenePrepBar: React.FC<ScenePrepBarProps> = ({ dm, onUpdateDm }) => {
  const scenes = dm.savedScenes ?? [];
  const encounter = dm.encounter;
  const origin = encounter.savedSceneId
    ? scenes.find((s) => s.id === encounter.savedSceneId)
    : undefined;
  const dirty = isSceneDirty(encounter, scenes);
  const [status, setStatus] = useState('');

  const flash = (text: string) => {
    setStatus(text);
    window.setTimeout(() => setStatus(''), 2200);
  };

  const confirmLeave = () =>
    !dirty ||
    window.confirm(
      `A cena “${encounter.name.trim() || 'Cena Atual'}” tem mudanças que não foram salvas. Trocar mesmo assim?`
    );

  const save = (asNew: boolean) => {
    onUpdateDm((prev) => {
      const result = saveScene(prev.savedScenes ?? [], prev.encounter, { asNew });
      return {
        ...prev,
        savedScenes: result.list,
        encounter: { ...prev.encounter, savedSceneId: result.id },
      };
    });
    flash(asNew || !origin ? 'Cena salva nas preparadas.' : 'Cena atualizada.');
  };

  const load = (scene: SavedScene) => {
    if (scene.id === encounter.savedSceneId && !dirty) return;
    if (!confirmLeave()) return;
    onUpdateDm((prev) => ({ ...prev, encounter: loadScene(scene, prev.encounter) }));
    flash(`“${scene.name}” carregada.`);
  };

  const startBlank = () => {
    if (!confirmLeave()) return;
    onUpdateDm((prev) => ({ ...prev, encounter: blankScene(prev.encounter) }));
  };

  const remove = (scene: SavedScene) => {
    if (
      !window.confirm(`Excluir a cena preparada “${scene.name}”? A cena atual continua como está.`)
    ) {
      return;
    }
    onUpdateDm((prev) => ({
      ...prev,
      savedScenes: (prev.savedScenes ?? []).filter((s) => s.id !== scene.id),
      encounter:
        prev.encounter.savedSceneId === scene.id
          ? { ...prev.encounter, savedSceneId: undefined }
          : prev.encounter,
    }));
  };

  return (
    <section
      aria-labelledby="scene-prep-heading"
      className="flex flex-col gap-3 border-b-2 border-z-rule pb-4 lg:flex-row lg:items-start lg:justify-between"
    >
      <div className="min-w-0 flex-1">
        <h2 id="scene-prep-heading" className="font-gothic text-[18px] leading-none text-z-ink3">
          cenas preparadas
        </h2>
        {scenes.length === 0 ? (
          <p className="mt-2 font-typewriter text-[13px] text-z-ink3">
            Nenhuma ainda. Monte a cena abaixo (oponentes, desafios, notas) e salve para usar na
            sessão.
          </p>
        ) : (
          <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Cenas preparadas">
            {scenes.map((scene) => {
              const current = scene.id === encounter.savedSceneId;
              const foes = scene.encounter.combatants.length;
              const pois = scene.encounter.poiIds?.length ?? 0;
              return (
                <li key={scene.id}>
                  <button
                    type="button"
                    aria-pressed={current}
                    onClick={() => load(scene)}
                    className={`z-btn ctl-md gap-2 ${current ? 'is-active' : ''}`}
                    title={`Carregar “${scene.name}”`}
                  >
                    <span className="max-w-[16rem] truncate py-0.5 leading-[1.35]">{scene.name}</span>
                    <span className="inline-flex items-center gap-1 font-mono text-[12px] tabular-nums">
                      <Swords className="h-3 w-3" aria-hidden="true" />
                      {foes}
                      <span className="sr-only"> oponentes,</span>
                      <Compass className="ml-1 h-3 w-3" aria-hidden="true" />
                      {pois}
                      <span className="sr-only"> desafios</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="flex shrink-0 flex-col items-start gap-1.5 lg:items-end">
        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" onClick={() => save(false)} className="z-btn ctl-md gap-1.5">
            <Save className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {origin ? 'Atualizar cena' : 'Salvar cena'}
          </button>
          {origin ? (
            <button type="button" onClick={() => save(true)} className="z-btn ctl-md">
              Salvar como nova
            </button>
          ) : null}
          <button type="button" onClick={startBlank} className="z-btn ctl-md gap-1.5">
            <FilePlus2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Cena em branco
          </button>
          {origin ? (
            <button
              type="button"
              onClick={() => remove(origin)}
              className="z-btn-ghost flex h-8 w-8 items-center justify-center p-0 hover:text-z-app2"
              aria-label={`Excluir a cena preparada ${origin.name}`}
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>
        <p role="status" className="min-h-[18px] font-typewriter text-[12px] text-z-ink2">
          {status ||
            (dirty && origin ? (
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2 w-2 bg-z-app2" aria-hidden="true" />
                Mudanças desde a última vez que salvou
              </span>
            ) : null)}
        </p>
      </div>
    </section>
  );
};
