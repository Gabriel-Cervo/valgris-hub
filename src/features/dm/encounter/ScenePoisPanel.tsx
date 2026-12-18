import React, { useMemo, useState } from 'react';
import { ArrowUpRight, MessageSquare, Plus, X } from 'lucide-react';
import type { SendWhisperInput } from '../../../lib/campaign-repository';
import type { CharacterSheet, EncounterState, PlayerWhisper, PointOfInterestEntry } from '../../../types';
import { normalizePoiState, scenePoiIds, togglePoiInScene } from '../dm-utils';

interface ScenePoisPanelProps {
  encounter: EncounterState;
  challenges: PointOfInterestEntry[];
  sheets?: CharacterSheet[];
  onSendWhisper?: (input: SendWhisperInput) => Promise<PlayerWhisper | null>;
  onUpdateEncounter: (updater: (prev: EncounterState) => EncounterState) => void;
  onSaveChallenge: (poi: PointOfInterestEntry, isNew: boolean) => void;
  onOpenChallenge: (poiId: string) => void;
}

/** Desafios e pontos de interesse postos na cena, com as pistas à mão para marcar na mesa. */
export const ScenePoisPanel: React.FC<ScenePoisPanelProps> = ({
  encounter,
  challenges,
  sheets = [],
  onSendWhisper,
  onUpdateEncounter,
  onSaveChallenge,
  onOpenChallenge,
}) => {
  const [whisperPickKey, setWhisperPickKey] = useState<string | null>(null);
  const [whisperFeedback, setWhisperFeedback] = useState<string | null>(null);
  const ids = scenePoiIds(encounter);
  const byId = useMemo(() => new Map(challenges.map((c) => [c.id, c])), [challenges]);
  const inScene = ids.map((id) => byId.get(id)).filter((c): c is PointOfInterestEntry => !!c);
  const missing = ids.length - inScene.length;
  const available = challenges.filter((c) => !ids.includes(c.id));
  const [pick, setPick] = useState('');

  const toggle = (id: string) => onUpdateEncounter((prev) => togglePoiInScene(prev, id));
  const pickId = available.some((c) => c.id === pick) ? pick : (available[0]?.id ?? '');

  const toggleInfo = (poi: PointOfInterestEntry, index: number) =>
    onSaveChallenge(
      {
        ...poi,
        information: poi.information.map((item, idx) =>
          idx === index ? { ...item, revealed: !item.revealed } : item
        ),
      },
      false
    );

  return (
    <section aria-labelledby="enc-pois-heading" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="enc-pois-heading" className="z-tag text-[14px]">
          Desafios na cena ({inScene.length})
        </h2>
        <div className="flex flex-wrap items-center gap-1.5">
          <select
            aria-label="Escolher desafio para pôr na cena"
            value={pickId}
            onChange={(e) => setPick(e.target.value)}
            disabled={available.length === 0}
            className="z-input max-w-[260px] px-2 py-1.5 text-[13px]"
          >
            {available.length === 0 ? <option value="">Todos já estão na cena</option> : null}
            {available.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
                {c.scene ? ` (${c.scene})` : ''}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={!pickId}
            onClick={() => pickId && toggle(pickId)}
            className="z-btn ctl-md gap-1.5"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            Pôr na cena
          </button>
        </div>
      </div>

      {inScene.length === 0 ? (
        <p className="border-2 border-dashed border-z-rule px-4 py-3 font-typewriter text-[13px] text-z-ink3">
          Nenhum desafio na cena. Escolha acima ou use “Pôr na cena” na aba Desafios e Pontos.
        </p>
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {inScene.map((poi) => {
            const revealed = poi.information.filter((i) => i.revealed).length;
            return (
              <li
                key={poi.id}
                className="border-y-2 border-r-2 border-l-[6px] border-z-rule border-l-z-app bg-surface p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-typewriter text-[12px] text-z-ink3">
                      {[poi.scene, normalizePoiState(poi.state)].filter(Boolean).join(' · ')}
                    </p>
                    <h3 className="font-anton text-[18px] uppercase leading-tight tracking-[0.03em] text-z-paper">
                      {poi.name}
                    </h3>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onOpenChallenge(poi.id)}
                      className="z-btn ctl-sm gap-1"
                      aria-label={`Abrir ${poi.name}`}
                    >
                      Abrir
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggle(poi.id)}
                      className="z-btn-ghost flex h-7 w-7 items-center justify-center p-0 hover:text-z-app2"
                      aria-label={`Tirar ${poi.name} da cena`}
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {poi.description ? (
                  <p className="mt-2 line-clamp-3 font-typewriter text-[14px] leading-relaxed text-z-ink2">
                    {poi.description}
                  </p>
                ) : null}

                <dl className="mt-2 grid gap-x-4 gap-y-1 text-[13px] sm:grid-cols-2">
                  <div>
                    <dt className="font-typewriter text-[12px] uppercase text-z-ink3">Perícias</dt>
                    <dd className="text-z-paper">{poi.skills || '—'}</dd>
                  </div>
                  <div>
                    <dt className="font-typewriter text-[12px] uppercase text-z-app">
                      Peça da solução
                    </dt>
                    <dd className="text-z-paper">{poi.solutionPiece || '—'}</dd>
                  </div>
                </dl>

                {poi.information.length > 0 ? (
                  <details className="mt-3 border-t-2 border-z-rule pt-2">
                    <summary className="cursor-pointer font-anton text-[14px] uppercase tracking-[0.04em] text-z-paper">
                      Pistas{' '}
                      <span className="font-mono text-[13px] tabular-nums text-z-ink2">
                        {revealed}/{poi.information.length}
                      </span>
                    </summary>
                    <ul className="mt-2 space-y-1.5">
                      {poi.information.map((info, idx) => {
                        const rowKey = `${poi.id}-${idx}`;
                        const picking = whisperPickKey === rowKey;
                        return (
                          <li key={rowKey} className="space-y-1.5">
                            <div className="flex items-start justify-between gap-2">
                              <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-2 text-[13px]">
                                <input
                                  type="checkbox"
                                  checked={Boolean(info.revealed)}
                                  onChange={() => toggleInfo(poi, idx)}
                                  className="mt-0.5 h-4 w-4 shrink-0 accent-z-app"
                                />
                                <span
                                  className={
                                    info.revealed ? 'text-z-ink3 line-through' : 'text-z-paper'
                                  }
                                >
                                  <span className="font-typewriter text-z-app">{info.name}</span>{' '}
                                  {info.desc}
                                </span>
                              </label>
                              {onSendWhisper && sheets.length > 0 ? (
                                <button
                                  type="button"
                                  onClick={() => setWhisperPickKey(picking ? null : rowKey)}
                                  aria-expanded={picking}
                                  title="Sussurrar esta pista a um jogador"
                                  aria-label={`Sussurrar pista ${info.name}`}
                                  className={`z-btn-ghost flex h-7 w-7 shrink-0 items-center justify-center p-0 ${
                                    picking ? 'text-z-app2' : 'text-z-ink3 hover:text-z-app2'
                                  }`}
                                >
                                  <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                              ) : null}
                            </div>
                            {picking ? (
                              <div className="ml-6 flex flex-wrap items-center gap-1">
                                <span className="font-typewriter text-[12px] text-z-ink3">Sussurrar:</span>
                                {sheets.map((sh) => (
                                  <button
                                    key={sh.id}
                                    type="button"
                                    onClick={() => {
                                      if (!info.revealed) toggleInfo(poi, idx);
                                      void onSendWhisper?.({
                                        targetSheetId: sh.id,
                                        kind: 'note',
                                        text: `${info.name}: ${info.desc}`,
                                      });
                                      setWhisperPickKey(null);
                                      setWhisperFeedback(`Pista sussurrada para ${sh.name}.`);
                                      window.setTimeout(() => setWhisperFeedback(null), 2400);
                                    }}
                                    className="z-btn ctl-sm border-z-app2 text-z-app2"
                                  >
                                    {sh.name}
                                  </button>
                                ))}
                              </div>
                            ) : null}
                          </li>
                        );
                      })}
                    </ul>
                    {whisperFeedback ? (
                      <p role="status" className="mt-2 font-typewriter text-[12px] text-z-ok">
                        {whisperFeedback}
                      </p>
                    ) : null}
                  </details>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}

      {missing > 0 ? (
        <p className="font-typewriter text-[12px] text-z-ink3">
          {missing === 1 ? '1 desafio da cena' : `${missing} desafios da cena`} não existe mais na
          lista.{' '}
          <button
            type="button"
            onClick={() =>
              onUpdateEncounter((prev) => ({
                ...prev,
                poiIds: scenePoiIds(prev).filter((id) => byId.has(id)),
              }))
            }
            className="text-z-app underline decoration-2 underline-offset-2"
          >
            Limpar
          </button>
        </p>
      ) : null}
    </section>
  );
};
