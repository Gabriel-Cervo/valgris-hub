import React from 'react';
import type { SendWhisperInput } from '../../lib/campaign-repository';
import type {
  CharacterSheet,
  DmState,
  EncounterState,
  PlayerWhisper,
  PointOfInterestEntry,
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
import { ScenePoisPanel } from './encounter/ScenePoisPanel';
import { ScenePrepBar } from './encounter/ScenePrepBar';
import { ChasePanel, modeOf, SceneModeSwitch, StealthPanel } from './encounter/SceneModes';

interface EncounterTrackerTabProps {
  dm: DmState;
  encounter: EncounterState;
  sheets: CharacterSheet[];
  threats: ThreatEntry[];
  rollHistory: RollResult[];
  onUpdateEncounter: (updater: (prev: EncounterState) => EncounterState) => void;
  onUpdateSheet: (sheetId: string, patch: PlayerSheetPatch) => void;
  onUpdateDm: (updater: (prev: DmState) => DmState) => void;
  onSaveChallenge: (poi: PointOfInterestEntry, isNew: boolean) => void;
  onOpenChallenge: (poiId: string) => void;
  onSendWhisper?: (input: SendWhisperInput) => Promise<PlayerWhisper | null>;
  onRollAttack: (
    threat: ThreatEntry,
    attack: NamedDescription,
    secret: boolean,
    actorName?: string
  ) => void;
}

export const EncounterTrackerTab: React.FC<EncounterTrackerTabProps> = ({
  dm,
  encounter,
  sheets,
  threats,
  rollHistory,
  onUpdateEncounter,
  onUpdateSheet,
  onUpdateDm,
  onSaveChallenge,
  onOpenChallenge,
  onSendWhisper,
  onRollAttack,
}) => {
  const mode = modeOf(encounter);
  const pois = (
    <ScenePoisPanel
      encounter={encounter}
      challenges={dm.challenges}
      sheets={sheets}
      onSendWhisper={onSendWhisper}
      onUpdateEncounter={onUpdateEncounter}
      onSaveChallenge={onSaveChallenge}
      onOpenChallenge={onOpenChallenge}
    />
  );
  return (
    <div className="space-y-8">
      <ScenePrepBar dm={dm} onUpdateDm={onUpdateDm} />
      <SceneModeSwitch encounter={encounter} sheets={sheets} onUpdateEncounter={onUpdateEncounter} />

      {mode === 'perseguicao' ? (
        <>
          <ChasePanel encounter={encounter} sheets={sheets} onUpdateEncounter={onUpdateEncounter} />
          {pois}
          <NotesAndRolls encounter={encounter} rollHistory={rollHistory} onUpdateEncounter={onUpdateEncounter} />
        </>
      ) : null}
      {mode === 'furtividade' ? (
        <>
          <StealthPanel encounter={encounter} sheets={sheets} onUpdateEncounter={onUpdateEncounter} />
          {pois}
          <NotesAndRolls encounter={encounter} rollHistory={rollHistory} onUpdateEncounter={onUpdateEncounter} />
        </>
      ) : null}
      {mode === 'combate' ? (
        <>
          <RoundStrip encounter={encounter} onUpdateEncounter={onUpdateEncounter} />
          {pois}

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
          <NotesAndRolls encounter={encounter} rollHistory={rollHistory} onUpdateEncounter={onUpdateEncounter} />
        </>
      ) : null}
    </div>
  );
};
