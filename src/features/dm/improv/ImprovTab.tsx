import React, { useEffect, useState } from 'react';
import { Activity, BookOpenText, Coins, Compass, Dices, Hourglass, MapPin, UserRound, EyeOff } from 'lucide-react';
import { consumeImprovRequest, IMPROV_NAV_EVENT, type ImprovNavRequest } from '../../../lib/improv-nav';
import type { SendWhisperInput } from '../../../lib/campaign-repository';
import type { CampaignState, DmState, PlayerWhisper } from '../../../types';
import { NpcPanel } from './NpcPanel';
import { ClocksPanel } from './ClocksPanel';
import { PlacePanel } from './PlacePanel';
import { SecretsPanel } from './SecretsPanel';
import { ActivityPanel } from './ActivityPanel';
import { RecapPanel } from './RecapPanel';
import { LootPanel } from './LootPanel';
import { TravelPanel } from '../travel/TravelPanel';
import { TablesPanel } from './TablesPanel';
import type { UpdateDm } from './improv-types';

export type ImprovSection = 'tabelas' | 'npc' | 'lugar' | 'segredos' | 'relogios' | 'viagem' | 'espolio' | 'recap' | 'atividade';

const SECTIONS: readonly ImprovSection[] = ['tabelas', 'npc', 'lugar', 'segredos', 'relogios', 'viagem', 'espolio', 'recap', 'atividade'];

const SECTION_KEY = 'valgris-hub:improv-section:v1';

interface ImprovTabProps {
  state: CampaignState;
  dm: DmState;
  onUpdateDm: UpdateDm;
  onUpdateState: (updater: (prev: CampaignState) => CampaignState) => void;
  onSendWhisper?: (input: SendWhisperInput) => Promise<PlayerWhisper | null>;
}

export const ImprovTab: React.FC<ImprovTabProps> = ({ state, dm, onUpdateDm, onUpdateState, onSendWhisper }) => {
  // Pedido de fora (Cmd+K, gaveta Mais) que chegou antes de a aba montar
  const [initialRequest] = useState<ImprovNavRequest | null>(() => consumeImprovRequest());
  const [openTableId, setOpenTableId] = useState<string | null>(initialRequest?.tableId ?? null);
  const [section, setSection] = useState<ImprovSection>(() => {
    if (initialRequest && SECTIONS.includes(initialRequest.section as ImprovSection)) {
      return initialRequest.section as ImprovSection;
    }
    try {
      const saved = sessionStorage.getItem(SECTION_KEY);
      if (SECTIONS.includes(saved as ImprovSection)) return saved as ImprovSection;
    } catch {
      // storage indisponível
    }
    return 'tabelas';
  });
  useEffect(() => {
    const onRequest = (e: Event) => {
      const req = (e as CustomEvent<ImprovNavRequest>).detail;
      consumeImprovRequest();
      if (SECTIONS.includes(req.section as ImprovSection)) setSection(req.section as ImprovSection);
      setOpenTableId(req.tableId ?? null);
    };
    window.addEventListener(IMPROV_NAV_EVENT, onRequest);
    return () => window.removeEventListener(IMPROV_NAV_EVENT, onRequest);
  }, []);
  useEffect(() => {
    try {
      sessionStorage.setItem(SECTION_KEY, section);
    } catch {
      // storage indisponível
    }
  }, [section]);

  const secretsOpen = (dm.secrets ?? []).filter((s) => !s.revealed).length;
  const sections = [
    { id: 'tabelas', label: 'Tabelas', icon: Dices, count: null },
    { id: 'npc', label: 'NPC na hora', icon: UserRound, count: (dm.sessionNpcs ?? []).length },
    { id: 'lugar', label: 'Lugar', icon: MapPin, count: null },
    { id: 'segredos', label: 'Segredos', icon: EyeOff, count: secretsOpen },
    { id: 'relogios', label: 'Relógios', icon: Hourglass, count: (dm.clocks ?? []).length },
    { id: 'viagem', label: 'Viagem', icon: Compass, count: null },
    { id: 'espolio', label: 'Espólio', icon: Coins, count: null },
    { id: 'recap', label: 'Recap', icon: BookOpenText, count: null },
    { id: 'atividade', label: 'Atividade', icon: Activity, count: null },
  ] as const;

  return (
    <div className="space-y-6">
      <nav aria-label="Ferramentas de improviso" className="flex flex-wrap items-center gap-1.5 border-b-[3px] border-z-paper pb-4 max-sm:flex-nowrap max-sm:overflow-x-auto max-sm:[&>*]:shrink-0 max-sm:-mx-4 max-sm:px-4">
        {sections.map((s) => {
          const Icon = s.icon;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setSection(s.id)}
              aria-pressed={section === s.id}
              className={`z-btn ctl-md gap-2 ${section === s.id ? 'is-active' : ''}`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              {s.label}
              {s.count ? <span className="tabular-nums">({s.count})</span> : null}
            </button>
          );
        })}
      </nav>

      {section === 'tabelas' ? (
        <TablesPanel
          dm={dm}
          onUpdateDm={onUpdateDm}
          openTableId={openTableId}
          onOpened={() => setOpenTableId(null)}
        />
      ) : null}
      {section === 'npc' ? <NpcPanel dm={dm} onUpdateDm={onUpdateDm} /> : null}
      {section === 'lugar' ? <PlacePanel dm={dm} onUpdateDm={onUpdateDm} /> : null}
      {section === 'relogios' ? <ClocksPanel dm={dm} onUpdateDm={onUpdateDm} /> : null}
      {section === 'viagem' ? <TravelPanel state={state} onUpdateState={onUpdateState} /> : null}
      {section === 'espolio' ? <LootPanel state={state} onUpdateState={onUpdateState} /> : null}
      {section === 'recap' ? <RecapPanel state={state} onUpdateState={onUpdateState} /> : null}
      {section === 'atividade' ? <ActivityPanel state={state} dm={dm} onUpdateDm={onUpdateDm} /> : null}
      {section === 'segredos' ? <SecretsPanel dm={dm} sheets={state.sheets} onUpdateDm={onUpdateDm} onSendWhisper={onSendWhisper} /> : null}
    </div>
  );
};
