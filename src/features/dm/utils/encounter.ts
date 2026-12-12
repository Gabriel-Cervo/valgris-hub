import { clamp } from '../../../lib/math';
import { newId } from '../../../lib/id';
import { slugify } from '../../../lib/obsidian-parser';
import { COMBAT_PHASES } from '../../../lib/op2-rules';
import type { EncounterCombatant, EncounterState, ThreatEntry } from '../../../types';

/**
 * Adds one or more independent numbered instances of a ThreatEntry into the EncounterState.
 */
export function addThreatToEncounter(
  encounter: EncounterState,
  threat: ThreatEntry,
  count = 1
): EncounterState {
  const safeCount = clamp(Math.trunc(count), 1, 12);
  const existingForThreat = encounter.combatants.filter(
    (c) => c.kind === 'threat' && c.refId === threat.id
  );
  const usedNames = new Set(encounter.combatants.map((c) => c.name));

  // If adding more when a single unnumbered copy already exists, rename existing to "<Name> 1"
  let updatedCombatants = [...encounter.combatants];
  let nextNumber = existingForThreat.length + 1;

  if (existingForThreat.length === 1 && existingForThreat[0].name === threat.name) {
    const firstId = existingForThreat[0].id;
    const renamed = `${threat.name} 1`;
    updatedCombatants = updatedCombatants.map((c) =>
      c.id === firstId ? { ...c, name: renamed } : c
    );
    usedNames.delete(threat.name);
    usedNames.add(renamed);
    nextNumber = 2;
  }

  const additions: EncounterCombatant[] = [];
  for (let i = 0; i < safeCount; i++) {
    let instanceName: string;
    if (existingForThreat.length === 0 && safeCount === 1) {
      instanceName = threat.name;
    } else {
      while (usedNames.has(`${threat.name} ${nextNumber}`)) {
        nextNumber++;
      }
      instanceName = `${threat.name} ${nextNumber}`;
      nextNumber++;
    }
    usedNames.add(instanceName);

    additions.push({
      id: newId(`cmb-${slugify(threat.name) || 'ameaca'}`),
      kind: 'threat',
      refId: threat.id,
      name: instanceName,
      pvCurrent: Math.max(1, threat.pv),
      pvMax: Math.max(1, threat.pv),
      rd: threat.rd,
      element: threat.element,
      declaredPhase: null,
      actedThisRound: false,
      conditions: [],
      notes: '',
    });
  }

  return {
    ...encounter,
    active: true,
    combatants: [...updatedCombatants, ...additions],
  };
}

/**
 * Advances the OP2 Beta 1.2 combat phase (Geral -> Distância -> Corpo a Corpo -> next Round Geral).
 * Starting a new round resets `actedThisRound` and `declaredPhase` on all combatants.
 */
export function advanceEncounterPhase(encounter: EncounterState): EncounterState {
  const currentIdx = COMBAT_PHASES.findIndex((p) => p.id === encounter.currentPhase);
  const nextIdx = currentIdx === -1 ? 0 : (currentIdx + 1) % COMBAT_PHASES.length;
  const wrappedToNewRound = nextIdx === 0;

  return {
    ...encounter,
    active: true,
    currentPhase: COMBAT_PHASES[nextIdx].id,
    round: wrappedToNewRound ? encounter.round + 1 : encounter.round,
    combatants: wrappedToNewRound
      ? encounter.combatants.map((c) => ({
          ...c,
          actedThisRound: false,
          declaredPhase: null,
        }))
      : encounter.combatants,
  };
}

export function adjustCombatantHp(
  encounter: EncounterState,
  combatantId: string,
  delta: number
): EncounterState {
  return {
    ...encounter,
    combatants: encounter.combatants.map((c) => {
      if (c.id !== combatantId) return c;
      const nextPv = clamp(c.pvCurrent + delta, 0, c.pvMax);
      return { ...c, pvCurrent: nextPv };
    }),
  };
}

export function toggleCombatantCondition(
  encounter: EncounterState,
  combatantId: string,
  conditionName: string
): EncounterState {
  const cleaned = conditionName.trim();
  if (!cleaned) return encounter;
  return {
    ...encounter,
    combatants: encounter.combatants.map((c) => {
      if (c.id !== combatantId) return c;
      const exists = c.conditions.includes(cleaned);
      return {
        ...c,
        conditions: exists
          ? c.conditions.filter((item) => item !== cleaned)
          : [...c.conditions, cleaned],
      };
    }),
  };
}
