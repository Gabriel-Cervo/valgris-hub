import { describe, expect, it } from 'vitest';
import { filterPublicRules } from '../components/PlayerQuickRulesModal';

describe('PlayerQuickRulesModal · busca pública', () => {
  it('encontra regras, condições e perícias ignorando acentos', () => {
    const all = filterPublicRules('');
    expect(all.rules.length).toBeGreaterThan(0);
    expect(all.conditions.length).toBeGreaterThan(0);
    expect(all.skills.length).toBeGreaterThan(0);

    const crit = filterPublicRules('critico', 'rules');
    expect(crit.rules.length).toBeGreaterThan(0);
    expect(crit.conditions).toHaveLength(0);

    const percep = filterPublicRules('percepcao', 'skills');
    expect(percep.skills.some((s) => s.id === 'percepcao')).toBe(true);
  });

  it('filtra apenas condições quando selecionado', () => {
    const conds = filterPublicRules('vulneravel', 'conditions');
    expect(conds.conditions.length).toBeGreaterThan(0);
    expect(conds.rules).toHaveLength(0);
    expect(conds.skills).toHaveLength(0);
  });
});
