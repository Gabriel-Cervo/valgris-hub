import React, { useState } from 'react';
import { Dices, Flame } from 'lucide-react';
import { executeOp2Roll, rollSingleDie, SKILLS, stepDie } from '../../lib/op2-rules';
import type { CharacterSheet, PlayerSheetPatch, RollResult, SkillId } from '../../types';
import {
  CASTLE_ACTIVITIES,
  CRAFT_DIFFICULTIES,
  FIRESIDE_BONUS_NOTE,
  advanceClock,
  appendPrepNote,
  buildFiresidePdPatch,
  craftDt,
  craftTests,
  firesideTheme,
  skillTest,
  trainingSlices,
  type CastleActivityId,
  type FiresideTheme,
  type InterludeTestOption,
} from './sheet-utils';

export interface InterludePanelProps {
  sheet: CharacterSheet;
  canApply: boolean;
  onApply: (patch: PlayerSheetPatch) => void;
  onRollCommitted?: (roll: RollResult) => void;
}

const fieldClass = 'z-input h-10 w-full min-w-0 px-2.5 text-[14px]';
const labelClass = 'flex min-w-0 flex-col gap-1 text-[13px] text-z-ink3';

function useInterludeRoll({ sheet, onApply, onRollCommitted }: InterludePanelProps) {
  const [roll, setRoll] = useState<RollResult | null>(null);
  const run = (label: string, test: InterludeTestOption, dt: number) => {
    const result = executeOp2Roll({
      actorName: sheet.name,
      sheetId: sheet.id,
      label,
      dice: test.dice,
      dt,
      dreadDie: sheet.dreadDie,
    });
    setRoll(result);
    onRollCommitted?.(result);
    if (result.dreadCleared) onApply({ dreadDie: null });
  };
  return { roll, run, reset: () => setRoll(null) };
}

const RollLine: React.FC<{ roll: RollResult }> = ({ roll }) => (
  <p
    className={`border-l-[4px] bg-z-black px-3 py-2 text-[13px] tabular-nums ${
      roll.success ? 'border-l-z-app text-z-paper' : 'border-l-z-app2 text-z-app2'
    }`}
  >
    {roll.label}: {roll.total} contra DT {roll.dt} —{' '}
    <strong className="font-anton">
      {roll.isCritSuccess ? 'sucesso crítico' : roll.isCritFailure ? 'falha crítica' : roll.success ? 'sucesso' : 'falha'}
    </strong>
  </p>
);

/** Interlúdio de Fogueira: 1d4 de tema, uma lembrança e a escolha da recompensa. */
export const FiresidePanel: React.FC<InterludePanelProps> = ({ sheet, canApply, onApply }) => {
  const [theme, setTheme] = useState<FiresideTheme | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const pdFull = sheet.pd.current >= sheet.pd.max;

  const claimPd = () => {
    const roll = rollSingleDie(4);
    const patch = buildFiresidePdPatch(sheet, roll);
    onApply(patch);
    setDone(`Rolou ${roll}: PD ${sheet.pd.current} → ${patch.pd?.current}.`);
  };

  const claimDie = () => {
    onApply({ prepAdvantage: appendPrepNote(sheet.prepAdvantage, FIRESIDE_BONUS_NOTE) });
    setDone('+d4 anotado na Vantagem de Preparação. Apague quando usar.');
  };

  return (
    <div className="space-y-3">
      <p className="text-[13px] text-z-ink2">
        1× por viagem ou noite de abrigo, um jogador voluntário conta uma lembrança de cerca de 1 minuto. Se outro PJ
        contracenar, os dois podem criar ou aproximar uma Relação.
      </p>
      <button
        type="button"
        onClick={() => {
          setTheme(firesideTheme(rollSingleDie(4)));
          setDone(null);
        }}
        className="z-btn ctl-lg"
      >
        <Dices className="h-4 w-4 text-z-app" aria-hidden="true" />
        <span>{theme ? 'Sortear outro tema' : 'Sortear tema (1d4)'}</span>
      </button>

      <div aria-live="polite" className="space-y-3">
        {theme ? (
          <>
            <div className="border-[2px] border-z-rule bg-z-black px-3 py-3">
              <p className="text-[13px] text-z-ink3">
                {theme.roll} · {theme.suit}
              </p>
              <p className="font-anton text-[20px] text-z-paper">{theme.title}</p>
              <p className="mt-1 text-[14px] text-z-ink2">{theme.question}</p>
            </div>
            {done ? (
              <p className="border-l-[4px] border-l-z-app bg-z-black px-3 py-2 text-[13px] text-z-paper">{done}</p>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" disabled={!canApply} onClick={claimDie} className="z-btn ctl-lg">
                  Guardar +d4 para a próxima cena
                </button>
                <button type="button" disabled={!canApply || pdFull} onClick={claimPd} className="z-btn-primary ctl-lg">
                  <Flame className="h-4 w-4" aria-hidden="true" />
                  <span>Recuperar +1d4 PD</span>
                </button>
              </div>
            )}
          </>
        ) : null}
      </div>
    </div>
  );
};

/** Tempo no Castelo: uma atividade individual por fase de abrigo. */
export const CastleTimePanel: React.FC<InterludePanelProps> = (props) => {
  const { sheet, canApply, onApply } = props;
  const [activity, setActivity] = useState<CastleActivityId>('lesao');
  const [skillId, setSkillId] = useState<SkillId>('vigor');
  const [craftId, setCraftId] = useState('oficio');
  const [difficulty, setDifficulty] = useState(CRAFT_DIFFICULTIES[1].id);
  const [repair, setRepair] = useState(false);
  const [hasMaster, setHasMaster] = useState(false);
  const [clockId, setClockId] = useState('');
  const [clockName, setClockName] = useState('');
  const [severity, setSeverity] = useState(3);
  const [done, setDone] = useState<string | null>(null);
  const { roll, run, reset } = useInterludeRoll(props);

  const clear = () => {
    reset();
    setDone(null);
  };

  const meta = CASTLE_ACTIVITIES.find((a) => a.id === activity)!;
  const skill = skillTest(sheet, skillId);
  const crafts = craftTests(sheet);
  const craft = crafts.find((c) => c.id === craftId) ?? crafts[0];
  const dt = craftDt(CRAFT_DIFFICULTIES.find((d) => d.id === difficulty)!.dt, repair);

  const slices = trainingSlices(sheet.skills[skillId]);
  const trainingTitle = `Treino: ${skill.label} (${slices ? stepDie(sheet.skills[skillId], 1) : sheet.skills[skillId]})`;
  const injuryClocks = sheet.clocks.filter((c) => c.kind === 'lesao' && c.filled < c.total);
  const injuryClock = injuryClocks.find((c) => c.id === clockId);
  const training = sheet.clocks.find((c) => c.kind === 'treino' && c.title === trainingTitle && c.filled < c.total);
  const injuryTitle = clockName.trim();

  const spendPhase = () => {
    const testPassed = roll?.success === true;
    if (activity === 'lesao') {
      const result = advanceClock(sheet.clocks, {
        clockId: injuryClock?.id,
        title: `Superação: ${injuryTitle}`,
        kind: 'lesao',
        total: severity,
        testPassed,
      });
      onApply({ clocks: result.clocks });
      setClockId(result.completed ? '' : result.clock.id);
      setDone(
        `${result.clock.title}: ${result.clock.filled}/${result.clock.total}.${
          result.completed ? ' Superada — o Mestre ajusta +3 PD máximos e a penalidade.' : ''
        }`
      );
      return;
    }
    const note = appendPrepNote(sheet.prepAdvantage, `Treino: +1 passo em ${skill.label} até o próximo abrigo`);
    if (!hasMaster || !slices) {
      onApply({ prepAdvantage: note });
      setDone('+1 passo temporário anotado na Vantagem de Preparação.');
      return;
    }
    const result = advanceClock(sheet.clocks, {
      clockId: training?.id,
      title: trainingTitle,
      kind: 'treino',
      total: slices,
      testPassed,
    });
    onApply({ prepAdvantage: note, clocks: result.clocks });
    setDone(
      `${result.clock.title}: ${result.clock.filled}/${result.clock.total}.${
        result.completed ? ' Completo — o Mestre torna o passo permanente.' : ''
      }`
    );
  };

  const testsClock = activity === 'lesao' || (activity === 'treino' && hasMaster && slices !== null);
  const blocked = !canApply || (activity === 'lesao' && !injuryClock && !injuryTitle);

  return (
    <div className="space-y-3">
      <p className="text-[13px] text-z-ink2">Uma atividade por personagem em cada fase de abrigo no Castelo.</p>
      <label className={labelClass}>
        Atividade
        <select
          value={activity}
          onChange={(e) => {
            const next = e.target.value as CastleActivityId;
            setActivity(next);
            setSkillId(next === 'lesao' ? 'vigor' : skillId);
            clear();
          }}
          className={fieldClass}
        >
          {CASTLE_ACTIVITIES.map((a) => (
            <option key={a.id} value={a.id}>
              {a.title}
            </option>
          ))}
        </select>
      </label>
      <p className="border-[2px] border-z-rule bg-z-black px-3 py-2.5 text-[13px] text-z-ink2">{meta.summary}</p>

      {activity === 'lesao' ? (
        <div className="grid gap-2 sm:grid-cols-2">
          {injuryClocks.length > 0 ? (
            <label className={labelClass}>
              Relógio
              <select
                value={injuryClock?.id ?? ''}
                onChange={(e) => {
                  setClockId(e.target.value);
                  clear();
                }}
                className={fieldClass}
              >
                <option value="">Novo relógio</option>
                {injuryClocks.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title} ({c.filled}/{c.total})
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          {!injuryClock ? (
            <>
              <label className={labelClass}>
                Lesão
                <input
                  value={clockName}
                  onChange={(e) => setClockName(e.target.value)}
                  placeholder="Ex.: Sem um olho"
                  maxLength={60}
                  className={fieldClass}
                />
              </label>
              <label className={labelClass}>
                Gravidade
                <select value={severity} onChange={(e) => setSeverity(Number(e.target.value))} className={fieldClass}>
                  <option value={3}>Moderada (3 fatias)</option>
                  <option value={4}>Perda severa (4 fatias)</option>
                </select>
              </label>
            </>
          ) : null}
        </div>
      ) : null}

      {activity === 'lesao' || activity === 'treino' ? (
        <label className={labelClass}>
          Perícia
          <select
            value={skillId}
            onChange={(e) => {
              setSkillId(e.target.value as SkillId);
              clear();
            }}
            className={fieldClass}
          >
            {SKILLS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label} ({sheet.skills[s.id]})
              </option>
            ))}
          </select>
        </label>
      ) : null}

      {activity === 'treino' ? (
        <label className="flex min-h-10 items-center gap-2 text-[13px] text-z-ink2">
          <input type="checkbox" checked={hasMaster} onChange={(e) => setHasMaster(e.target.checked)} />
          Há um morador ou aliado Mestre (d10+) nesta perícia
        </label>
      ) : null}

      {activity === 'fabricar' ? (
        <div className="grid gap-2 sm:grid-cols-2">
          <label className={labelClass}>
            Perícia
            <select
              value={craft.id}
              onChange={(e) => {
                setCraftId(e.target.value);
                clear();
              }}
              className={fieldClass}
            >
              {crafts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label} ({c.dice[1]})
                </option>
              ))}
            </select>
          </label>
          <label className={labelClass}>
            Complexidade
            <select
              value={difficulty}
              onChange={(e) => {
                setDifficulty(e.target.value);
                clear();
              }}
              className={fieldClass}
            >
              {CRAFT_DIFFICULTIES.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.label} (DT {d.dt})
                </option>
              ))}
            </select>
          </label>
          <label className="flex min-h-10 items-center gap-2 text-[13px] text-z-ink2">
            <input
              type="checkbox"
              checked={repair}
              onChange={(e) => {
                setRepair(e.target.checked);
                clear();
              }}
            />
            É um conserto (DT −3)
          </label>
        </div>
      ) : null}

      <div aria-live="polite" className="space-y-2">
        {roll ? <RollLine roll={roll} /> : null}
        {done ? (
          <p className="border-l-[4px] border-l-z-app bg-z-black px-3 py-2 text-[13px] text-z-paper">{done}</p>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {activity === 'fabricar' ? (
          <button
            type="button"
            disabled={!canApply}
            onClick={() => run(repair ? 'Consertar' : 'Fabricar', craft, dt)}
            className="z-btn-primary ctl-lg"
          >
            <Dices className="h-4 w-4" aria-hidden="true" />
            <span>Rolar contra DT {dt}</span>
          </button>
        ) : null}
        {testsClock ? (
          <button
            type="button"
            disabled={!canApply || roll !== null || done !== null}
            onClick={() => run(`${meta.title} (${skill.label})`, skill, 10)}
            className="z-btn ctl-lg"
          >
            <Dices className="h-4 w-4 text-z-app" aria-hidden="true" />
            <span>Teste opcional (DT 10)</span>
          </button>
        ) : null}
        {activity === 'lesao' || activity === 'treino' ? (
          <button type="button" disabled={blocked || done !== null} onClick={spendPhase} className="z-btn-primary ctl-lg">
            Dedicar esta fase
          </button>
        ) : null}
      </div>
    </div>
  );
};
