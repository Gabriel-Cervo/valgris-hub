import React, { useState } from 'react';
import { Coins, Dices, Package } from 'lucide-react';
import { CASTLE_TARGET, deliverLoot, parseLoot, rollLoot, type LootResult } from '../../../lib/loot';
import type { CampaignState } from '../../../types';

interface LootPanelProps {
  state: CampaignState;
  onUpdateState: (updater: (prev: CampaignState) => CampaignState) => void;
}

/** Sorteia um achado e entrega em um toque a um PJ ou ao cofre do Castelo. */
export const LootPanel: React.FC<LootPanelProps> = ({ state, onUpdateState }) => {
  const [loot, setLoot] = useState<LootResult | null>(null);
  const [custom, setCustom] = useState('');
  const [message, setMessage] = useState('');
  const dm = state.dm;
  const pcs = state.sheets;

  const roll = () => {
    setMessage('');
    setLoot(rollLoot(dm?.tables));
  };
  const applyCustom = () => {
    if (!custom.trim()) return;
    setMessage('');
    setLoot(parseLoot(custom));
    setCustom('');
  };
  const give = (target: string, label: string) => {
    if (!loot) return;
    onUpdateState((prev) => deliverLoot(prev, loot, target));
    setMessage(`Entregue: ${loot.kind === 'silver' ? `${loot.amount} prata` : loot.title} → ${label}.`);
    setLoot(null);
  };

  return (
    <section aria-label="Espólio" className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={roll} className="z-btn-primary ctl-lg gap-2">
          <Dices className="h-4 w-4 shrink-0" aria-hidden="true" />
          Rolar achado
        </button>
        <label className="sr-only" htmlFor="loot-custom">Achado manual</label>
        <input
          id="loot-custom"
          value={custom}
          onChange={(e) => setCustom(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && applyCustom()}
          placeholder="Ou digite: 5 moedas de prata, lanterna velha…"
          className="z-input min-w-0 flex-1 px-3 py-2 text-[16px] sm:text-[15px]"
        />
        <button type="button" onClick={applyCustom} className="z-btn ctl-md">Usar</button>
      </div>

      {loot ? (
        <div role="status" aria-live="polite" className="z-panel space-y-3 border-l-[6px] border-l-z-app p-4">
          <p className="flex items-start gap-2 font-typewriter text-[17px] leading-snug text-z-paper">
            {loot.kind === 'silver' ? (
              <Coins className="mt-0.5 h-5 w-5 shrink-0 text-z-app" aria-hidden="true" />
            ) : (
              <Package className="mt-0.5 h-5 w-5 shrink-0 text-z-app" aria-hidden="true" />
            )}
            {loot.text}
          </p>
          <p className="font-typewriter text-[13px] text-z-ink3">
            {loot.kind === 'silver' ? 'Vira prata da ficha ou do cofre.' : 'Vira uma carta de item na ficha do PJ.'} Entregar a:
          </p>
          <div className="flex flex-wrap gap-1.5">
            {pcs.map((s) => (
              <button key={s.id} type="button" onClick={() => give(s.id, s.name)} className="z-btn ctl-md">
                {s.name}
              </button>
            ))}
            {loot.kind === 'silver' ? (
              <button type="button" onClick={() => give(CASTLE_TARGET, 'Castelo')} className="z-btn ctl-md border-z-app2 text-z-app2">
                Cofre do Castelo
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {message ? (
        <p role="status" aria-live="polite" className="font-typewriter text-[14px] text-z-ink2">
          {message}
        </p>
      ) : null}
    </section>
  );
};
