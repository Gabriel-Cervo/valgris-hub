import React from 'react';
import type {
  CharacterSheet,
  EncounterState,
  NamedDescription,
  PlayerSheetPatch,
  RollResult,
  ThreatEntry,
} from '../../types';
import { FoesPanel } from './encounter/FoesPanel';
import { MembraneCountdown } from './encounter/MembraneCountdown';
import { NotesAndRolls } from './encounter/NotesAndRolls';
import { PartyPanel } from './encounter/PartyPanel';
import { RoundStrip } from './encounter/RoundStrip';

interface EncounterTrackerTabProps {
  encounter: EncounterState;
  sheets: CharacterSheet[];
  threats: ThreatEntry[];
  rollHistory: RollResult[];
  onUpdateEncounter: (updater: (prev: EncounterState) => EncounterState) => void;
  onUpdateSheet: (sheetId: string, patch: PlayerSheetPatch) => void;
  onRollAttack: (
    threat: ThreatEntry,
    attack: NamedDescription,
    secret: boolean,
    actorName?: string
  ) => void;
}

export const EncounterTrackerTab: React.FC<EncounterTrackerTabProps> = ({
  encounter,
  sheets,
  threats,
  rollHistory,
  onUpdateEncounter,
  onUpdateSheet,
  onRollAttack,
}) => (
  <div className="space-y-8">
    <RoundStrip encounter={encounter} onUpdateEncounter={onUpdateEncounter} />

    <div className="grid items-start gap-10 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
      <PartyPanel sheets={sheets} onUpdateSheet={onUpdateSheet} />
      <FoesPanel
        encounter={encounter}
        threats={threats}
        onUpdateEncounter={onUpdateEncounter}
        onRollAttack={onRollAttack}
      />
    </div>

    <MembraneCountdown encounter={encounter} onUpdateEncounter={onUpdateEncounter} />
    <NotesAndRolls
      encounter={encounter}
      rollHistory={rollHistory}
      onUpdateEncounter={onUpdateEncounter}
    />
  </div>
);
