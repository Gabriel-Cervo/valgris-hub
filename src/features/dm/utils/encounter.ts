import { clamp } from '../../../lib/math';
import { newId } from '../../../lib/id';
import { slugify } from '../../../lib/obsidian-parser';
import { COMBAT_PHASES } from '../../../lib/op2-rules';
import type {
  EncounterCombatant,
  EncounterState,
  NarrativeRangeBand,
  ThreatEntry,
} from '../../../types';

export const NARRATIVE_RANGE_BANDS: readonly { id: NarrativeRangeBand; label: string }[] = [
  { id: 'corpo-a-corpo', label: 'Corpo a corpo' },
  { id: 'curto', label: 'Curto' },
  { id: 'medio', label: 'Médio' },
  { id: 'longo', label: 'Longo' },
] as const;

export type BatchHpMode = 'full' | 'half' | 'heal';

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
      ? encounter.combatants.map((c) => {
          const nextDurations = c.conditionDurations
            ? Object.fromEntries(
                Object.entries(c.conditionDurations)
                  .filter(([name]) => c.conditions.includes(name))
                  .map(([name, rem]) => [name, Math.max(0, rem - 1)])
              )
            : undefined;
          return {
            ...c,
            actedThisRound: false,
            declaredPhase: null,
            ...(nextDurations && Object.keys(nextDurations).length > 0
              ? { conditionDurations: nextDurations }
              : { conditionDurations: undefined }),
          };
        })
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
  conditionName: string,
  durationRounds?: number | null
): EncounterState {
  const cleaned = conditionName.trim();
  if (!cleaned) return encounter;
  return {
    ...encounter,
    combatants: encounter.combatants.map((c) => {
      if (c.id !== combatantId) return c;
      const exists = c.conditions.includes(cleaned);
      if (exists) {
        const nextDur = c.conditionDurations ? { ...c.conditionDurations } : undefined;
        if (nextDur) delete nextDur[cleaned];
        return {
          ...c,
          conditions: c.conditions.filter((item) => item !== cleaned),
          conditionDurations: nextDur && Object.keys(nextDur).length > 0 ? nextDur : undefined,
        };
      }
      const nextDur =
        durationRounds && durationRounds > 0
          ? { ...(c.conditionDurations ?? {}), [cleaned]: Math.trunc(durationRounds) }
          : c.conditionDurations;
      return {
        ...c,
        conditions: [...c.conditions, cleaned],
        ...(nextDur ? { conditionDurations: nextDur } : {}),
      };
    }),
  };
}

/** Aplica dano (cheio ou metade) ou cura em vários combatentes numa única passada. */
export function applyBatchCombatantHp(
  encounter: EncounterState,
  targets: Array<{ id: string; mode: BatchHpMode }>,
  amount: number
): EncounterState {
  const cleanAmt = Math.max(0, Math.trunc(amount));
  if (cleanAmt === 0 || targets.length === 0) return encounter;
  const byId = new Map(targets.map((t) => [t.id, t.mode]));
  return {
    ...encounter,
    combatants: encounter.combatants.map((c) => {
      const mode = byId.get(c.id);
      if (!mode) return c;
      const delta =
        mode === 'heal'
          ? cleanAmt
          : mode === 'half'
            ? -Math.floor(cleanAmt / 2)
            : -cleanAmt;
      return { ...c, pvCurrent: clamp(c.pvCurrent + delta, 0, c.pvMax) };
    }),
  };
}

/** Alterna a faixa de distância narrativa do oponente (Teatro da Mente, sem grid). */
export function cycleCombatantRangeBand(
  encounter: EncounterState,
  combatantId: string
): EncounterState {
  const order: Array<NarrativeRangeBand | undefined> = [
    undefined,
    'corpo-a-corpo',
    'curto',
    'medio',
    'longo',
  ];
  return {
    ...encounter,
    combatants: encounter.combatants.map((c) => {
      if (c.id !== combatantId) return c;
      const idx = order.indexOf(c.rangeBand);
      const next = order[(idx + 1) % order.length];
      return { ...c, rangeBand: next };
    }),
  };
}
