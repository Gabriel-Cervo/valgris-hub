import { newId } from '../../../lib/id';
import type { DmState, EncounterState, SavedScene } from '../../../types';

/** Desafios e pontos de interesse postos na cena. */
export function scenePoiIds(encounter: EncounterState): string[] {
  return encounter.poiIds ?? [];
}

export function isPoiInScene(encounter: EncounterState, poiId: string): boolean {
  return scenePoiIds(encounter).includes(poiId);
}

/** Põe o desafio na cena, ou tira se já estiver. */
export function togglePoiInScene(encounter: EncounterState, poiId: string): EncounterState {
  const ids = scenePoiIds(encounter);
  return {
    ...encounter,
    poiIds: ids.includes(poiId) ? ids.filter((id) => id !== poiId) : [...ids, poiId],
  };
}

/**
 * Retrato da cena para guardar: oponentes com PV cheio, rodada 1, nada declarado.
 * A Membrana não entra (é do Castelo e da campanha, não da cena).
 */
export function snapshotScene(encounter: EncounterState): EncounterState {
  const { savedSceneId: _origin, ...rest } = encounter;
  return {
    ...rest,
    active: false,
    round: 1,
    currentPhase: 'geral',
    combatants: encounter.combatants.map((c) => ({
      ...c,
      pvCurrent: c.pvMax,
      pdCurrent: c.pdMax ?? c.pdCurrent,
      declaredPhase: null,
      actedThisRound: false,
      conditions: [],
    })),
    poiIds: [...scenePoiIds(encounter)],
    countdownCurrent: 0,
    scene: encounter.scene ? freshMode(encounter.scene) : undefined,
  };
}

/** Perseguição e furtividade voltam ao começo, com o mesmo modelo e a mesma área. */
function freshMode(scene: NonNullable<EncounterState['scene']>): EncounterState['scene'] {
  return {
    ...scene,
    chase: scene.chase
      ? {
          ...scene.chase,
          round: 1,
          runners: scene.chase.runners.map((r) => ({ ...r, pa: 0, caught: false })),
        }
      : undefined,
    stealth: scene.stealth
      ? {
          ...scene.stealth,
          round: 1,
          areaProgress: 0,
          phase: 'personagens',
          hiding: Object.fromEntries(Object.keys(scene.stealth.hiding).map((k) => [k, []])),
          lastCreatureAction: undefined,
        }
      : undefined,
  };
}

/** Grava a cena atual: atualiza a cena de origem ou cria uma nova. */
export function saveScene(
  list: SavedScene[],
  encounter: EncounterState,
  options: { asNew?: boolean; now?: string } = {}
): { list: SavedScene[]; id: string } {
  const now = options.now ?? new Date().toISOString();
  const name = encounter.name.trim() || 'Cena sem nome';
  const existing =
    !options.asNew && encounter.savedSceneId
      ? list.find((s) => s.id === encounter.savedSceneId)
      : undefined;
  if (existing) {
    const updated: SavedScene = {
      ...existing,
      name,
      savedAt: now,
      encounter: snapshotScene(encounter),
    };
    return { list: list.map((s) => (s.id === existing.id ? updated : s)), id: existing.id };
  }
  const id = newId('cena');
  return {
    list: [...list, { id, name, savedAt: now, encounter: snapshotScene({ ...encounter, name }) }],
    id,
  };
}

/** Carrega uma cena preparada no encontro, mantendo a Membrana atual. */
export function loadScene(scene: SavedScene, current: EncounterState): EncounterState {
  return {
    ...structuredClone(scene.encounter),
    name: scene.name,
    membraneState: current.membraneState,
    savedSceneId: scene.id,
  };
}

/** Cena em branco, para começar a preparar a próxima. */
export function blankScene(current: EncounterState): EncounterState {
  return {
    active: false,
    name: 'Cena Atual',
    round: 1,
    currentPhase: 'geral',
    membraneState: current.membraneState,
    combatants: [],
    dmNotes: '',
    poiIds: [],
  };
}

/** A cena mudou desde que foi salva (ou nunca foi salva e tem conteúdo)? */
export function isSceneDirty(encounter: EncounterState, list: SavedScene[]): boolean {
  const origin = encounter.savedSceneId
    ? list.find((s) => s.id === encounter.savedSceneId)
    : undefined;
  if (!origin) {
    return (
      encounter.combatants.length > 0 ||
      scenePoiIds(encounter).length > 0 ||
      Boolean(encounter.dmNotes.trim())
    );
  }
  const a = snapshotScene(encounter);
  const b = snapshotScene({ ...origin.encounter, membraneState: encounter.membraneState });
  return sceneKey(a) !== sceneKey(b) || encounter.name.trim() !== origin.name;
}

function sceneKey(e: EncounterState): string {
  return JSON.stringify({
    combatants: e.combatants.map((c) => [c.refId, c.name, c.pvMax, c.notes ?? '']),
    poiIds: e.poiIds ?? [],
    dmNotes: e.dmNotes,
    mode: e.scene?.mode ?? 'combate',
    countdown: [e.countdownName ?? '', e.countdownMax ?? 0],
  });
}

/** Para onde vai o desafio: a cena atual ou uma cena preparada (pelo id). */
export const CURRENT_SCENE = 'atual';

export interface SceneTarget {
  id: string;
  name: string;
  poiIds: string[];
}

/** Cena atual primeiro, depois as preparadas, na ordem em que foram salvas. */
export function sceneTargets(dm: DmState): SceneTarget[] {
  return [
    {
      id: CURRENT_SCENE,
      name: dm.encounter.name.trim() || 'Cena Atual',
      poiIds: scenePoiIds(dm.encounter),
    },
    ...(dm.savedScenes ?? []).map((s) => ({
      id: s.id,
      name: s.name,
      poiIds: scenePoiIds(s.encounter),
    })),
  ];
}

/**
 * Põe (ou tira) o desafio numa cena. Numa cena preparada que está carregada agora,
 * muda as duas juntas, para a cena atual não ficar "com mudanças" sem o Mestre ter mexido nela.
 */
export function togglePoiInTarget(dm: DmState, target: string, poiId: string): DmState {
  if (target === CURRENT_SCENE) {
    return { ...dm, encounter: togglePoiInScene(dm.encounter, poiId) };
  }
  const scene = (dm.savedScenes ?? []).find((s) => s.id === target);
  if (!scene) return dm;
  const adding = !isPoiInScene(scene.encounter, poiId);
  const apply = (enc: EncounterState): EncounterState =>
    isPoiInScene(enc, poiId) === adding ? enc : togglePoiInScene(enc, poiId);
  return {
    ...dm,
    savedScenes: (dm.savedScenes ?? []).map((s) =>
      s.id === target ? { ...s, encounter: apply(s.encounter) } : s
    ),
    encounter: dm.encounter.savedSceneId === target ? apply(dm.encounter) : dm.encounter,
  };
}
