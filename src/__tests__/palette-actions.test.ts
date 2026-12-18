import { describe, expect, it } from 'vitest';
import { parsePaletteSlashCommand } from '../lib/command-palette';
import { createInitialCampaignState } from '../lib/seed-campaign';

describe('parsePaletteSlashCommand', () => {
  const sheets = createInitialCampaignState('teste').sheets;

  it('interpreta /nota e /n', () => {
    expect(parsePaletteSlashCommand('/nota Abadia está cercada', sheets)).toEqual({
      kind: 'note',
      text: 'Abadia está cercada',
    });
    expect(parsePaletteSlashCommand('/n Pista achada', sheets)).toEqual({
      kind: 'note',
      text: 'Pista achada',
    });
  });

  it('interpreta /r com pool de dados OP2 e DT opcional', () => {
    expect(parsePaletteSlashCommand('/r d8 + d6 dt 10', sheets)).toEqual({
      kind: 'roll',
      dice: ['d8', 'd6'],
      dt: 10,
      raw: 'd8 + d6 dt 10',
    });
    expect(parsePaletteSlashCommand('/r invalido', sheets)).toBeNull();
  });

  it('interpreta /w e /sussurro casando nome de PJ sem acento', () => {
    const first = sheets[0];
    const firstToken = first.name.split(' ')[0];
    const cmd = parsePaletteSlashCommand(`/w ${firstToken} Você ouve passos atrás da porta`, sheets);
    expect(cmd).toEqual({
      kind: 'whisper',
      targetSheetId: first.id,
      targetName: first.name,
      text: 'Você ouve passos atrás da porta',
    });
  });
});
