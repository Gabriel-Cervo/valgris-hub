import { describe, expect, it } from 'vitest';
import {
  blankScene,
  CURRENT_SCENE,
  sceneTargets,
  togglePoiInTarget,
  groupChallengesByScene,
  isPoiInScene,
  isSceneDirty,
  loadScene,
  saveScene,
  snapshotScene,
  togglePoiInScene,
} from '../features/dm/dm-utils';
import type { DmState, EncounterState, PointOfInterestEntry } from '../types';

function makeEncounter(overrides: Partial<EncounterState> = {}): EncounterState {
  return {
    active: true,
    name: 'Salão do Órgão',
    round: 3,
    currentPhase: 'corpo-a-corpo',
    membraneState: 'danificada',
    combatants: [
      {
        id: 'cmb-1',
        kind: 'threat',
        refId: 'lobo',
        name: 'Lobo',
        pvCurrent: 2,
        pvMax: 14,
        declaredPhase: 'geral',
        actedThisRound: true,
        conditions: ['Caído'],
      },
    ],
    dmNotes: 'reforços na rodada 3',
    countdownName: 'Órgão',
    countdownCurrent: 2,
    countdownMax: 5,
    ...overrides,
  };
}

describe('desafios na cena', () => {
  it('põe e tira um desafio da cena', () => {
    const enc = makeEncounter();
    const withPoi = togglePoiInScene(enc, 'poi-a');
    expect(isPoiInScene(withPoi, 'poi-a')).toBe(true);
    expect(togglePoiInScene(withPoi, 'poi-a').poiIds).toEqual([]);
  });

  it('agrupa a lista por caso e cena, na ordem em que aparecem', () => {
    const poi = (id: string, caseName?: string, scene?: string) =>
      ({ id, name: id, caseName, scene }) as PointOfInterestEntry;
    const groups = groupChallengesByScene([
      poi('a', 'Caso', 'Cena 1'),
      poi('b'),
      poi('c', 'Caso', 'Cena 1'),
    ]);
    expect(groups.map((g) => [g.label, g.items.map((i) => i.id)])).toEqual([
      ['Caso · Cena 1', ['a', 'c']],
      ['Avulsos', ['b']],
    ]);
  });
});

describe('cenas preparadas', () => {
  it('o retrato volta a cena ao começo, com PV cheio e sem a Membrana de origem', () => {
    const snap = snapshotScene(togglePoiInScene(makeEncounter(), 'poi-a'));
    expect(snap).toMatchObject({
      active: false,
      round: 1,
      currentPhase: 'geral',
      countdownCurrent: 0,
    });
    expect(snap.combatants[0]).toMatchObject({
      pvCurrent: 14,
      declaredPhase: null,
      actedThisRound: false,
      conditions: [],
    });
    expect(snap.poiIds).toEqual(['poi-a']);
    expect(snap.dmNotes).toBe('reforços na rodada 3');
  });

  it('salvar cria, salvar de novo atualiza, "como nova" duplica', () => {
    const first = saveScene([], makeEncounter(), { now: 't1' });
    expect(first.list).toHaveLength(1);
    const loaded = loadScene(first.list[0], makeEncounter({ membraneState: 'intacta' }));
    expect(loaded.savedSceneId).toBe(first.id);
    expect(loaded.membraneState).toBe('intacta');

    const updated = saveScene(first.list, { ...loaded, name: 'Salão (noite)' }, { now: 't2' });
    expect(updated.id).toBe(first.id);
    expect(updated.list).toHaveLength(1);
    expect(updated.list[0]).toMatchObject({ name: 'Salão (noite)', savedAt: 't2' });

    const copy = saveScene(updated.list, loaded, { asNew: true });
    expect(copy.list).toHaveLength(2);
    expect(copy.id).not.toBe(first.id);
  });

  it('sabe quando a cena mudou desde que foi salva', () => {
    const { list } = saveScene([], makeEncounter());
    const loaded = loadScene(list[0], makeEncounter());
    expect(isSceneDirty(loaded, list)).toBe(false);
    // Combate rolando (PV, rodada) não conta como mudança de preparo
    expect(isSceneDirty({ ...loaded, round: 4, active: true }, list)).toBe(false);
    expect(isSceneDirty(togglePoiInScene(loaded, 'poi-b'), list)).toBe(true);
    expect(isSceneDirty(blankScene(loaded), list)).toBe(false);
  });
});

describe('pôr desafio direto numa cena', () => {
  function makeDm(): DmState {
    const { list } = saveScene([], makeEncounter({ name: 'Salão' }));
    return {
      threats: [],
      challenges: [],
      encounter: makeEncounter({ name: 'Ruínas' }),
      savedScenes: list,
      playerPins: {},
      sessionNotes: '',
    };
  }

  it('lista a cena atual primeiro e depois as preparadas', () => {
    expect(sceneTargets(makeDm()).map((t) => t.name)).toEqual(['Ruínas', 'Salão']);
  });

  it('na cena atual, mexe só no encontro', () => {
    const dm = togglePoiInTarget(makeDm(), CURRENT_SCENE, 'poi-a');
    expect(dm.encounter.poiIds).toEqual(['poi-a']);
    expect(dm.savedScenes?.[0].encounter.poiIds).toEqual([]);
  });

  it('numa preparada, mexe só nela, sem carregar', () => {
    const base = makeDm();
    const id = base.savedScenes![0].id;
    const dm = togglePoiInTarget(base, id, 'poi-a');
    expect(dm.savedScenes?.[0].encounter.poiIds).toEqual(['poi-a']);
    expect(dm.encounter.poiIds).toBeUndefined();
    expect(togglePoiInTarget(dm, id, 'poi-a').savedScenes?.[0].encounter.poiIds).toEqual([]);
  });

  it('numa preparada que está carregada, muda as duas e a cena não fica "com mudanças"', () => {
    const base = makeDm();
    const scene = base.savedScenes![0];
    const loaded = { ...base, encounter: loadScene(scene, base.encounter) };
    const dm = togglePoiInTarget(loaded, scene.id, 'poi-a');
    expect(dm.encounter.poiIds).toEqual(['poi-a']);
    expect(isSceneDirty(dm.encounter, dm.savedScenes!)).toBe(false);
  });
});
