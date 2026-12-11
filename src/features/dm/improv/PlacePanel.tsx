import React, { useMemo, useState } from 'react';
import { Dices, Pin, RefreshCw } from 'lucide-react';
import { allTables } from '../../../lib/factory-tables';
import { generatePlace, type PlaceDraft } from '../../../lib/improv-generators';
import { appendLog } from '../../../lib/session-log';
import type { DmState } from '../../../types';
import type { UpdateDm } from './improv-types';

interface PlacePanelProps {
  dm: DmState;
  onUpdateDm: UpdateDm;
}

export const PlacePanel: React.FC<PlacePanelProps> = ({ dm, onUpdateDm }) => {
  const tables = useMemo(() => allTables(dm.tables), [dm.tables]);
  const [place, setPlace] = useState<PlaceDraft | null>(null);
  const [pinned, setPinned] = useState(false);

  const roll = () => {
    setPlace(generatePlace(tables));
    setPinned(false);
  };

  const pin = () => {
    if (!place || pinned) return;
    onUpdateDm((prev) => appendLog(prev, 'tabela', `Lugar: ${place.name} — ${place.details.join('; ')}`));
    setPinned(true);
  };

  return (
    <section aria-label="Lugar na hora" className="max-w-2xl space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={roll} className="z-btn-primary ctl-lg gap-2">
          {place ? <RefreshCw className="h-4 w-4 shrink-0" aria-hidden="true" /> : <Dices className="h-4 w-4 shrink-0" aria-hidden="true" />}
          {place ? 'Gerar outro lugar' : 'Gerar lugar'}
        </button>
        <button type="button" onClick={pin} disabled={!place} className="z-btn ctl-lg gap-2">
          <Pin className="h-4 w-4 shrink-0" aria-hidden="true" />
          {pinned ? 'Fixado' : 'Fixar no resumo'}
        </button>
      </div>

      {place ? (
        <div role="status" aria-live="polite" className="z-panel border-l-[6px] border-l-z-app px-4 py-5">
          <h2 className="z-title text-[30px] leading-tight text-z-paper">{place.name}</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-6 font-typewriter text-[16px] leading-snug text-z-ink2 marker:text-z-app">
            {place.details.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ol>
        </div>
      ) : (
        <div className="border-[3px] border-dashed border-z-rule px-6 py-10 text-center">
          <p className="font-gothic text-[26px] leading-tight text-z-ink2">lugar nenhum.</p>
          <p className="mt-2 font-typewriter text-[13px] text-z-ink3">Um nome e três detalhes marcantes.</p>
        </div>
      )}
    </section>
  );
};
