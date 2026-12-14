import { describe, expect, it } from 'vitest';
import { sanitizeCampaignForPlayer } from '../lib/sanitize';
import { createInitialCampaignState } from '../lib/seed-campaign';
import type { DmState } from '../types';

/** Todo campo novo do Mestre mora em `dm`, que a visão do jogador zera por inteiro. */
describe('dados de preparo do Mestre nunca chegam ao jogador', () => {
  it('tabelas, segredos, NPCs, diário, relógios, viagem, calendário e cenas preparadas somem na sanitização', () => {
    const state = createInitialCampaignState();
    const dm = state.dm as DmState;
    const extra: Partial<DmState> = {
      tables: [
        {
          id: 't1',
          name: 'TABELA-SECRETA-DO-MESTRE',
          dice: '1d6',
          origin: 'custom',
          entries: [{ min: 1, max: 6, text: 'RESULTADO-SECRETO-DA-TABELA' }],
        },
      ],
      secrets: [
        {
          id: 's1',
          title: 'TITULO-DO-SEGREDO-SOLTO',
          text: 'SEGREDO-SOLTO-QUE-SO-O-MESTRE-SABE',
          revealed: false,
          revealedTo: [],
        },
      ],
      sessionNpcs: [
        {
          id: 'n1',
          name: 'NPC-IMPROVISADO',
          trade: 'ferreiro',
          trait: 'gagueja',
          wants: 'QUER-SECRETO',
          knows: 'SABE-SECRETO',
          hides: 'ESCONDE-SECRETO',
          underPressure: 'FOGE',
          savedAt: '2026-12-13T00:00:00Z',
        },
      ],
      sessionLog: [{ id: 'l1', kind: 'tabela', text: 'DIARIO-PRIVADO-DA-SESSAO', at: '2026-12-13' }],
      clocks: [
        {
          id: 'c1',
          name: 'RELOGIO-PRIVADO',
          current: 1,
          max: 6,
          omens: ['PRESSAGIO-PRIVADO'],
        },
      ],
      travel: { days: 3, watch: 1, journeySupply: 'd4', weather: 'CLIMA-PRIVADO', pendingOptions: [{ id: 'e', tableName: 'mata', text: 'ENCONTRO-PRIVADO' }] },
      calendar: { year: 1243, dayOfYear: 350 },
      hexRegions: { '0,0': 'TERRENO-PRIVADO-DO-MESTRE' },
      npcs: [
        {
          id: 'npc-x',
          name: 'NPC-RECORRENTE-DO-MESTRE',
          attitude: 'ATITUDE-PRIVADA',
          relations: [],
          notes: [],
          knows: [],
          quotes: [],
          history: [],
        },
      ],
      timeline: [
        { id: 'e1', kind: 'evento', title: 'MARCO-PRIVADO-DA-CAMPANHA', changes: [] },
      ],
      encounter: { ...dm.encounter, poiIds: ['DESAFIO-NA-CENA-PRIVADO'] },
      savedScenes: [
        {
          id: 'cena-1',
          name: 'CENA-PREPARADA-DO-MESTRE',
          savedAt: '2026-12-13T00:00:00Z',
          encounter: { ...dm.encounter, dmNotes: 'NOTA-DA-CENA-PREPARADA' },
        },
      ],
    };
    const full = { ...state, dm: { ...dm, ...extra } };
    const pub = sanitizeCampaignForPlayer(full);
    expect(pub.dm).toBeNull();
    const blob = JSON.stringify(pub);
    for (const probe of [
      'TABELA-SECRETA-DO-MESTRE',
      'RESULTADO-SECRETO-DA-TABELA',
      'SEGREDO-SOLTO-QUE-SO-O-MESTRE-SABE',
      'TITULO-DO-SEGREDO-SOLTO',
      'ESCONDE-SECRETO',
      'DIARIO-PRIVADO-DA-SESSAO',
      'RELOGIO-PRIVADO',
      'PRESSAGIO-PRIVADO',
      'CLIMA-PRIVADO',
      'ENCONTRO-PRIVADO',
      'TERRENO-PRIVADO-DO-MESTRE',
      'NPC-RECORRENTE-DO-MESTRE',
      'ATITUDE-PRIVADA',
      'MARCO-PRIVADO-DA-CAMPANHA',
      'DESAFIO-NA-CENA-PRIVADO',
      'CENA-PREPARADA-DO-MESTRE',
      'NOTA-DA-CENA-PREPARADA',
    ]) {
      expect(blob).not.toContain(probe);
    }
  });

  it('o estado inicial traz os segredos do vault só dentro de `dm`', () => {
    const state = createInitialCampaignState();
    const pub = sanitizeCampaignForPlayer(state);
    for (const s of state.dm?.secrets ?? []) {
      expect(JSON.stringify(pub)).not.toContain(s.text);
    }
  });
});
