import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BookOpen,
  Brain,
  Check,
  Coins,
  Dices,
  Edit3,
  ExternalLink,
  Flame,
  Lock,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  ATTRIBUTES,
  DIE_LEVEL_LABELS,
  DIE_STEPS,
  ELEMENTS,
  SKILLS,
  TIER_BONUS,
  stepDie,
} from '../../lib/op2-rules';
import type {
  AbilityEntry,
  AttackEntry,
  AttributeKey,
  CardData,
  CharacterSheet,
  DieStep,
  PartyResources,
  PlayerSheetPatch,
  ProfileType,
  SkillId,
  TierType,
} from '../../types';
import { DieGlyph } from './DieGlyph';
import { InlineMarkdown } from './InlineMarkdown';
import { VitalMeter } from './VitalMeter';
import {
  buildAttackRollDraft,
  buildSkillRollDraft,
  getCardChargesUsed,
  getCardMaxCharges,
  getCharacterMonogram,
  parseAbilityRollHint,
  toggleCardChargePip,
  type DiceRollDraft,
} from './sheet-utils';

interface SheetFrontProps {
  sheet: CharacterSheet;
  allCards: CardData[];
  personalCards: CardData[];
  ritualCards: CardData[];
  partyCards: CardData[];
  resources: PartyResources;
  canEditOperational: boolean;
  canEditStructural: boolean;
  onUpdateOperational: (patch: PlayerSheetPatch) => void;
  onUpdateFullSheet: (updater: (prev: CharacterSheet) => CharacterSheet) => void;
  onOpenRoller: (draft: DiceRollDraft) => void;
  onOpenOp2Modal: (mode: 'lesion' | 'trauma' | 'condition') => void;
}

const PROFILES: ProfileType[] = ['Vigilante', 'Executor', 'Analista'];
const TIERS: TierType[] = ['iniciante', 'veterano', 'elite', 'lenda'];

const PHASE_LABELS: Record<string, string> = {
  geral: 'Fase Geral',
  distancia: 'À Distância',
  'corpo-a-corpo': 'Corpo a Corpo',
};

const ptPlural = new Intl.PluralRules('pt-BR');

function pluralize(count: number, singular: string, plural: string): string {
  return `${count} ${ptPlural.select(count) === 'one' ? singular : plural}`;
}

export const SheetFront: React.FC<SheetFrontProps> = ({
  sheet,
  allCards,
  personalCards,
  ritualCards,
  partyCards,
  resources,
  canEditOperational,
  canEditStructural,
  onUpdateOperational,
  onUpdateFullSheet,
  onOpenRoller,
  onOpenOp2Modal,
}) => {
  const [skillFilter, setSkillFilter] = useState<'all' | 'trained'>('all');
  const [skillSearch, setSkillSearch] = useState('');
  const [editingHeader, setEditingHeader] = useState(false);
  const [editingEquipment, setEditingEquipment] = useState(false);
  const [equipmentDraft, setEquipmentDraft] = useState(sheet.equipmentNotes);
  const [prepDraft, setPrepDraft] = useState(sheet.prepAdvantage ?? '');
  const [editingPrep, setEditingPrep] = useState(false);

  // DM structural add forms
  const [addingAttack, setAddingAttack] = useState(false);
  const [newAttackName, setNewAttackName] = useState('');
  const [newAttackAttr, setNewAttackAttr] = useState<AttributeKey>('fisico');
  const [newAttackSkill, setNewAttackSkill] = useState<SkillId>('luta');
  const [newAttackDamage, setNewAttackDamage] = useState('RA + 1');
  const [newAttackDesc, setNewAttackDesc] = useState('');

  const [addingAbility, setAddingAbility] = useState(false);
  const [newAbilityName, setNewAbilityName] = useState('');
  const [newAbilityCost, setNewAbilityCost] = useState('');
  const [newAbilityDesc, setNewAbilityDesc] = useState('');

  const [addingSpecKind, setAddingSpecKind] = useState<'aptitude' | 'craft' | null>(null);
  const [newSpecName, setNewSpecName] = useState('');
  const [newSpecDie, setNewSpecDie] = useState<DieStep>('d6');

  const [linkingCard, setLinkingCard] = useState(false);
  const [cardLinkSearch, setCardLinkSearch] = useState('');

  useEffect(() => {
    setEditingHeader(false);
    setEditingEquipment(false);
    setEquipmentDraft(sheet.equipmentNotes);
    setEditingPrep(false);
    setPrepDraft(sheet.prepAdvantage ?? '');
    setAddingAttack(false);
    setAddingAbility(false);
    setAddingSpecKind(null);
    setLinkingCard(false);
  }, [sheet.id, sheet.equipmentNotes, sheet.prepAdvantage]);

  const filteredSkills = useMemo(() => {
    const q = skillSearch.trim().toLowerCase();
    return SKILLS.filter((def) => {
      const die = sheet.skills[def.id];
      const hasSpecs =
        (def.id === 'aptidao' && sheet.aptitudes.length > 0) ||
        (def.id === 'oficio' && sheet.crafts.length > 0);
      if (skillFilter === 'trained' && die === 'd4' && !hasSpecs) return false;
      if (!q) return true;
      return (
        def.label.toLowerCase().includes(q) ||
        ATTRIBUTES[def.attribute].label.toLowerCase().includes(q)
      );
    });
  }, [skillFilter, skillSearch, sheet.skills, sheet.aptitudes.length, sheet.crafts.length]);

  const linkableCards = useMemo(() => {
    if (!linkingCard) return [];
    const q = cardLinkSearch.trim().toLowerCase();
    return allCards
      .filter((c) => c.tipo === 'item' || c.tipo === 'ritual')
      .filter((c) => !q || c.titulo.toLowerCase().includes(q))
      .slice(0, 16);
  }, [linkingCard, cardLinkSearch, allCards]);

  const handleToggleCardCharge = (card: CardData, pipIndex: number) => {
    if (!canEditOperational) return;
    const max = getCardMaxCharges(card);
    if (max === 0) return;
    const currentUsed = getCardChargesUsed(sheet, card);
    const nextUsed = toggleCardChargePip(currentUsed, pipIndex, max);
    onUpdateOperational({
      cardChargesUsed: {
        ...sheet.cardChargesUsed,
        [card.id]: nextUsed,
      },
    });
  };

  const handleSpendPd = (cost: number) => {
    if (!canEditOperational || cost <= 0) return;
    const nextCurrent = Math.max(0, sheet.pd.current - cost);
    onUpdateOperational({ pd: { ...sheet.pd, current: nextCurrent } });
  };

  const handleRemoveMark = (kind: 'condition' | 'lesion' | 'trauma', id: string) => {
    if (!canEditOperational) return;
    if (kind === 'condition') {
      onUpdateOperational({ conditions: sheet.conditions.filter((c) => c.id !== id) });
    } else if (kind === 'lesion') {
      onUpdateOperational({ lesions: sheet.lesions.filter((c) => c.id !== id) });
    } else {
      onUpdateOperational({ traumas: sheet.traumas.filter((c) => c.id !== id) });
    }
  };

  const handleAddAttack = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditStructural || !newAttackName.trim()) return;
    const entry: AttackEntry = {
      id: `atk-${Date.now().toString(36)}`,
      name: newAttackName.trim(),
      attribute: newAttackAttr,
      skill: newAttackSkill,
      damageFormula: newAttackDamage.trim() || 'RA',
      phase: newAttackSkill === 'pontaria' ? 'distancia' : 'corpo-a-corpo',
      range: newAttackSkill === 'pontaria' ? 'curto' : 'corpo-a-corpo',
      element: 'mundano',
      desc: newAttackDesc.trim() || `${ATTRIBUTES[newAttackAttr].label} + ${newAttackSkill}`,
    };
    onUpdateFullSheet((prev) => ({ ...prev, attacks: [...prev.attacks, entry] }));
    setNewAttackName('');
    setNewAttackDesc('');
    setAddingAttack(false);
  };

  const handleAddAbility = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditStructural || !newAbilityName.trim()) return;
    const cost = newAbilityCost.trim() ? Number.parseInt(newAbilityCost, 10) : undefined;
    const entry: AbilityEntry = {
      id: `hab-${Date.now().toString(36)}`,
      name: newAbilityName.trim(),
      source: 'outro',
      costPd: cost && Number.isFinite(cost) && cost > 0 ? cost : undefined,
      desc: newAbilityDesc.trim(),
    };
    onUpdateFullSheet((prev) => ({ ...prev, abilities: [...prev.abilities, entry] }));
    setNewAbilityName('');
    setNewAbilityCost('');
    setNewAbilityDesc('');
    setAddingAbility(false);
  };

  const handleAddSpec = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditStructural || !addingSpecKind || !newSpecName.trim()) return;
    const entry = { name: newSpecName.trim(), die: newSpecDie };
    onUpdateFullSheet((prev) =>
      addingSpecKind === 'aptitude'
        ? { ...prev, aptitudes: [...prev.aptitudes, entry] }
        : { ...prev, crafts: [...prev.crafts, entry] }
    );
    setNewSpecName('');
    setAddingSpecKind(null);
  };

  const handleToggleAssignedCard = (cardId: string) => {
    if (!canEditStructural) return;
    onUpdateFullSheet((prev) => {
      const exists = prev.assignedCardIds.includes(cardId);
      return {
        ...prev,
        assignedCardIds: exists
          ? prev.assignedCardIds.filter((id) => id !== cardId)
          : [...prev.assignedCardIds, cardId],
      };
    });
  };

  const totalActiveMarks = sheet.lesions.length + sheet.traumas.length + sheet.conditions.length;

  return (
    <div className="space-y-6">
      {/* Cabeçalho Monumental de Dossiê (direto sobre o canvas, sem caixa SaaS) */}
      <header className="border-b border-line-strong pb-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex min-w-0 items-start gap-4">
            {/* Selo / Monograma ou Retrato em .dossier-frame reto */}
            <div className="dossier-frame relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-[2px] bg-surface">
              {sheet.avatarUrl ? (
                <img
                  src={sheet.avatarUrl}
                  alt={sheet.name}
                  width={64}
                  height={64}
                  className="h-full w-full object-cover"
                />
              ) : (
                <>
                  <svg
                    width={52}
                    height={52}
                    viewBox="0 0 56 56"
                    className="pointer-events-none absolute inset-0 m-auto opacity-35"
                    aria-hidden="true"
                  >
                    <path
                      d="M28 4L50 16V40L28 52L6 40V16L28 4Z"
                      fill="none"
                      stroke="#B5262E"
                      strokeWidth="1.2"
                    />
                  </svg>
                  <span className="font-display relative text-[22px] font-semibold tracking-wide text-ink">
                    {getCharacterMonogram(sheet.name)}
                  </span>
                </>
              )}
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                <h1 className="font-display text-[clamp(2.15rem,3.4vw,3rem)] font-semibold leading-[1.05] tracking-[-0.025em] text-ink">
                  {sheet.name}
                </h1>
                {sheet.alias ? (
                  <span className="font-display text-[22px] font-medium italic text-ink-muted">
                    {sheet.alias}
                  </span>
                ) : null}
                {!canEditOperational ? (
                  <span
                    className="inline-flex items-center gap-1 text-[13px] text-ink-muted"
                    title="Modo leitura — apenas o dono da ficha ou o Mestre pode editar"
                  >
                    <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> Somente leitura
                  </span>
                ) : null}
              </div>

              <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[14px] text-ink-secondary">
                <span className="font-medium text-ink">{sheet.profile}</span>
                <span className="text-ink-faint" aria-hidden="true">·</span>
                <span>{sheet.vocation}</span>
                <span className="text-ink-faint" aria-hidden="true">·</span>
                <span className="tabular-nums">
                  Nível {sheet.level} ({TIER_BONUS[sheet.tier]?.label ?? sheet.tier})
                </span>
                {sheet.playerName ? (
                  <>
                    <span className="text-ink-faint" aria-hidden="true">·</span>
                    <span>Jogador: {sheet.playerName}</span>
                  </>
                ) : null}
                {sheet.rpgpediaUrl ? (
                  <>
                    <span className="text-ink-faint" aria-hidden="true">·</span>
                    <a
                      href={sheet.rpgpediaUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-crimson-text [@media(hover:hover)]:hover:underline"
                    >
                      RPGpedia <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </>
                ) : null}
              </div>

              {/* Vantagem de Preparação */}
              <div className="mt-2 flex flex-wrap items-center gap-2 text-[13px]">
                <span className="text-ink-muted">Preparação:</span>
                {editingPrep ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      onUpdateOperational({ prepAdvantage: prepDraft.trim() });
                      setEditingPrep(false);
                    }}
                    className="flex flex-wrap items-center gap-1.5"
                  >
                    <input
                      type="text"
                      value={prepDraft}
                      onChange={(e) => setPrepDraft(e.target.value)}
                      placeholder="Ex.: Ração quente da Cozinha (+1d4 PV)…"
                      aria-label="Vantagem de preparação"
                      className="dossier-input w-full max-w-[18rem] rounded-[2px] px-2.5 py-1 text-[13px]"
                      autoFocus
                    />
                    <button
                      type="submit"
                      className="btn-secondary rounded-[2px] px-2.5 py-1 text-[13px] font-medium"
                    >
                      Salvar
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingPrep(false)}
                      className="btn-ghost rounded-[2px] px-2 py-1 text-[13px]"
                    >
                      Cancelar
                    </button>
                  </form>
                ) : (
                  <button
                    type="button"
                    disabled={!canEditOperational}
                    onClick={() => {
                      setPrepDraft(sheet.prepAdvantage ?? '');
                      setEditingPrep(true);
                    }}
                    className={`rounded-[2px] px-1.5 py-0.5 text-left ${
                      sheet.prepAdvantage ? 'text-ink' : 'italic text-ink-muted'
                    } ${canEditOperational ? '[@media(hover:hover)]:hover:bg-surface-hover' : 'cursor-default'}`}
                  >
                    {sheet.prepAdvantage ||
                      (canEditOperational ? 'Definir vantagem de preparação…' : 'Nenhuma')}
                  </button>
                )}
              </div>
            </div>
          </div>

          {canEditStructural ? (
            <button
              type="button"
              onClick={() => setEditingHeader((v) => !v)}
              className="btn-ghost inline-flex shrink-0 items-center gap-1.5 rounded-[2px] px-2.5 py-1.5 text-[13px] font-medium"
            >
              <Edit3 className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
              <span>{editingHeader ? 'Concluir edição' : 'Editar identidade'}</span>
            </button>
          ) : null}
        </div>

        {/* Edição inline de identidade (somente DM) */}
        {canEditStructural && editingHeader ? (
          <div className="mt-4 grid gap-3 border-t border-line pt-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="text-[13px] text-ink-secondary">
              Nome
              <input
                type="text"
                value={sheet.name}
                onChange={(e) =>
                  onUpdateFullSheet((prev) => ({ ...prev, name: e.target.value }))
                }
                className="dossier-input mt-1 w-full rounded-[2px] px-2.5 py-1.5 text-[14px]"
              />
            </label>
            <label className="text-[13px] text-ink-secondary">
              Alcunha / Alias
              <input
                type="text"
                value={sheet.alias ?? ''}
                onChange={(e) =>
                  onUpdateFullSheet((prev) => ({
                    ...prev,
                    alias: e.target.value || undefined,
                  }))
                }
                className="dossier-input mt-1 w-full rounded-[2px] px-2.5 py-1.5 text-[14px]"
              />
            </label>
            <label className="text-[13px] text-ink-secondary">
              Jogador
              <input
                type="text"
                value={sheet.playerName ?? ''}
                onChange={(e) =>
                  onUpdateFullSheet((prev) => ({
                    ...prev,
                    playerName: e.target.value || undefined,
                  }))
                }
                className="dossier-input mt-1 w-full rounded-[2px] px-2.5 py-1.5 text-[14px]"
              />
            </label>
            <label className="text-[13px] text-ink-secondary">
              URL do retrato (opcional)
              <input
                type="url"
                value={sheet.avatarUrl ?? ''}
                onChange={(e) =>
                  onUpdateFullSheet((prev) => ({
                    ...prev,
                    avatarUrl: e.target.value || undefined,
                  }))
                }
                placeholder="https://…"
                className="dossier-input mt-1 w-full rounded-[2px] px-2.5 py-1.5 text-[14px]"
              />
            </label>
            <label className="text-[13px] text-ink-secondary">
              Perfil
              <select
                value={sheet.profile}
                onChange={(e) =>
                  onUpdateFullSheet((prev) => ({
                    ...prev,
                    profile: e.target.value as ProfileType,
                  }))
                }
                className="dossier-input mt-1 w-full rounded-[2px] px-2.5 py-1.5 text-[14px]"
              >
                {PROFILES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-[13px] text-ink-secondary">
              Vocação
              <input
                type="text"
                value={sheet.vocation}
                onChange={(e) =>
                  onUpdateFullSheet((prev) => ({ ...prev, vocation: e.target.value }))
                }
                className="dossier-input mt-1 w-full rounded-[2px] px-2.5 py-1.5 text-[14px]"
              />
            </label>
            <label className="text-[13px] text-ink-secondary">
              Nível
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={20}
                value={sheet.level}
                onChange={(e) =>
                  onUpdateFullSheet((prev) => ({
                    ...prev,
                    level: Math.max(1, Number.parseInt(e.target.value, 10) || 1),
                  }))
                }
                className="dossier-input tabular-nums mt-1 w-full rounded-[2px] px-2.5 py-1.5 text-[14px]"
              />
            </label>
            <label className="text-[13px] text-ink-secondary">
              Patamar
              <select
                value={sheet.tier}
                onChange={(e) =>
                  onUpdateFullSheet((prev) => ({ ...prev, tier: e.target.value as TierType }))
                }
                className="dossier-input mt-1 w-full rounded-[2px] px-2.5 py-1.5 text-[14px]"
              >
                {TIERS.map((t) => (
                  <option key={t} value={t}>
                    {TIER_BONUS[t].label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        ) : null}
      </header>

      {/* Grade Editorial Assimétrica (3 colunas separadas por fios 1px, ZERO card dentro de card) */}
      <div className="grid gap-8 lg:grid-cols-12">
        {/* COLUNA 1 (Esquerda — 4 col): Atributos + Vitais + Marcas + Ataques */}
        <div className="min-w-0 space-y-7 lg:col-span-4">
          {/* Tríade de Atributos em grade contínua 1px */}
          <section aria-labelledby="section-attributes">
            <h2
              id="section-attributes"
              className="font-display mb-3 text-[22px] font-semibold leading-tight text-ink"
            >
              Atributos
            </h2>
            <div className="grid grid-cols-3 divide-x divide-line border-y border-line">
              {(['fisico', 'mente', 'emocao'] as AttributeKey[]).map((key) => {
                const meta = ATTRIBUTES[key];
                const die = sheet.attributes[key];
                return (
                  <div key={key} className="flex flex-col items-center py-3.5 px-2">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenRoller({
                          label: `Teste de ${meta.label}`,
                          dice: [die],
                          useDreadDie: Boolean(sheet.dreadDie),
                        })
                      }
                      title={`${meta.desc} Clique para rolar ${die}`}
                      className="group flex w-full flex-col items-center rounded-[2px] py-1 [@media(hover:hover)]:hover:bg-surface-hover"
                    >
                      <span className="text-[13px] font-medium text-ink-secondary">
                        {meta.label}
                      </span>
                      <DieGlyph
                        step={die}
                        size={26}
                        className="mt-2 text-ink-muted [@media(hover:hover)]:group-hover:text-crimson-text"
                      />
                      <span className="font-display tabular-nums mt-1 text-[34px] font-semibold leading-none tracking-[-0.02em] text-ink">
                        {die}
                      </span>
                    </button>

                    {canEditStructural ? (
                      <div className="mt-2 flex items-center gap-1 border-t border-line-subtle pt-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateFullSheet((prev) => ({
                              ...prev,
                              attributes: {
                                ...prev.attributes,
                                [key]: stepDie(prev.attributes[key], -1, true),
                              },
                            }))
                          }
                          aria-label={`Reduzir ${meta.label}`}
                          className="btn-ghost flex h-7 w-7 items-center justify-center rounded-[2px] text-[14px] text-ink-muted"
                        >
                          −
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateFullSheet((prev) => ({
                              ...prev,
                              attributes: {
                                ...prev.attributes,
                                [key]: stepDie(prev.attributes[key], 1, true),
                              },
                            }))
                          }
                          aria-label={`Aumentar ${meta.label}`}
                          className="btn-ghost flex h-7 w-7 items-center justify-center rounded-[2px] text-[14px] text-ink-muted"
                        >
                          +
                        </button>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Medidores táteis PV / PD / PA */}
          <section aria-labelledby="section-vitals">
            <h2
              id="section-vitals"
              className="font-display text-[22px] font-semibold leading-tight text-ink"
            >
              Recursos vitais
            </h2>

            <div className="mt-1">
              <VitalMeter
                label="Pontos de Vida"
                shortLabel="PV"
                variant="pv"
                current={sheet.pv.current}
                max={sheet.pv.max}
                nonLethal={sheet.pv.nonLethal}
                editable={canEditOperational}
                canEditMax={canEditOperational}
                onChange={(pv) => onUpdateOperational({ pv })}
                onTriggerZero={() => onOpenOp2Modal('lesion')}
                zeroActionLabel="Rolar lesão"
              />

              <VitalMeter
                label="Pontos de Determinação"
                shortLabel="PD"
                variant="pd"
                current={sheet.pd.current}
                max={sheet.pd.max}
                editable={canEditOperational}
                canEditMax={canEditOperational}
                onChange={(pd) => onUpdateOperational({ pd })}
                onTriggerZero={() => onOpenOp2Modal('trauma')}
                zeroActionLabel="Rolar trauma"
              />

              <VitalMeter
                label="Pontos de Armadura"
                shortLabel="PA"
                variant="pa"
                current={sheet.pa.current}
                max={sheet.pa.max}
                editable={canEditOperational}
                canEditMax={canEditOperational}
                onChange={(pa) => onUpdateOperational({ pa })}
              />
            </div>
          </section>

          {/* Lesões, Traumas & Condições ativas */}
          {totalActiveMarks > 0 ? (
            <section
              aria-labelledby="section-marks"
              className="border-t border-crimson-line pt-5"
            >
              <h2
                id="section-marks"
                className="font-display text-[22px] font-semibold leading-tight text-crimson-text"
              >
                Sequelas e condições ({totalActiveMarks})
              </h2>

              <div className="mt-3 divide-y divide-line-subtle">
                {sheet.lesions.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-2 border-l-2 border-l-crimson py-2.5 pl-3 text-[13px]"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 font-medium text-crimson-text">
                        <Activity className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{item.name}</span>
                        {item.permanent ? (
                          <span className="text-ink-muted">(Permanente)</span>
                        ) : null}
                      </div>
                      <p className="mt-0.5 text-[14px] text-ink-secondary">{item.effect}</p>
                    </div>
                    {canEditOperational ? (
                      <button
                        type="button"
                        onClick={() => handleRemoveMark('lesion', item.id)}
                        aria-label={`Remover lesão ${item.name}`}
                        className="btn-ghost flex h-8 w-8 shrink-0 items-center justify-center rounded-[2px] text-ink-muted"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    ) : null}
                  </div>
                ))}

                {sheet.traumas.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-2 border-l-2 border-l-valgris py-2.5 pl-3 text-[13px]"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 font-medium text-valgris-bright">
                        <Brain className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{item.name}</span>
                      </div>
                      <p className="mt-0.5 text-[14px] text-ink-secondary">{item.effect}</p>
                    </div>
                    {canEditOperational ? (
                      <button
                        type="button"
                        onClick={() => handleRemoveMark('trauma', item.id)}
                        aria-label={`Remover trauma ${item.name}`}
                        className="btn-ghost flex h-8 w-8 shrink-0 items-center justify-center rounded-[2px] text-ink-muted"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    ) : null}
                  </div>
                ))}

                {sheet.conditions.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-2 border-l-2 border-l-brass py-2.5 pl-3 text-[13px]"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 font-medium text-brass">
                        <Flame className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{item.name}</span>
                      </div>
                      <p className="mt-0.5 text-[14px] text-ink-secondary">{item.effect}</p>
                    </div>
                    {canEditOperational ? (
                      <button
                        type="button"
                        onClick={() => handleRemoveMark('condition', item.id)}
                        aria-label={`Remover condição ${item.name}`}
                        className="btn-ghost flex h-8 w-8 shrink-0 items-center justify-center rounded-[2px] text-ink-muted"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    ) : null}
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {/* Ataques */}
          <section aria-labelledby="section-attacks" className="border-t border-line-strong pt-5">
            <div className="flex items-baseline justify-between gap-2">
              <h2
                id="section-attacks"
                className="font-display text-[22px] font-semibold leading-tight text-ink"
              >
                Ataques
              </h2>
              {canEditStructural ? (
                <button
                  type="button"
                  onClick={() => setAddingAttack((v) => !v)}
                  className="btn-ghost inline-flex items-center gap-1 rounded-[2px] px-2 py-1 text-[13px] text-ink-secondary"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Novo ataque
                </button>
              ) : null}
            </div>

            <div className="mt-2 divide-y divide-line-subtle">
              {sheet.attacks.length === 0 ? (
                <p className="py-3 text-[14px] text-ink-muted">Nenhum ataque registrado.</p>
              ) : (
                sheet.attacks.map((atk) => {
                  const draft = buildAttackRollDraft(sheet, atk);
                  return (
                    <article key={atk.id} className="py-3.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="text-[15px] font-medium text-ink">{atk.name}</h3>
                          <div className="tabular-nums mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px] text-ink-muted">
                            <span className="font-medium text-ink">{draft.dice.join(' + ')}</span>
                            <span aria-hidden="true">·</span>
                            <span>Dano {atk.damageFormula}</span>
                            {atk.phase ? (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>{PHASE_LABELS[atk.phase] ?? atk.phase}</span>
                              </>
                            ) : null}
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onOpenRoller(draft)}
                            className="btn-secondary inline-flex items-center gap-1.5 rounded-[2px] px-2.5 py-1 text-[13px] font-medium"
                          >
                            <Dices className="h-3.5 w-3.5 text-crimson-text" aria-hidden="true" />
                            <span>Rolar</span>
                          </button>
                          {canEditStructural ? (
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateFullSheet((prev) => ({
                                  ...prev,
                                  attacks: prev.attacks.filter((a) => a.id !== atk.id),
                                }))
                              }
                              aria-label={`Remover ataque ${atk.name}`}
                              className="btn-ghost flex h-8 w-8 items-center justify-center rounded-[2px] text-ink-muted [@media(hover:hover)]:hover:text-crimson-text"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          ) : null}
                        </div>
                      </div>
                      <p className="mt-1.5 max-w-[64ch] text-[14px] leading-[1.55] text-ink-secondary">
                        <InlineMarkdown text={atk.desc} />
                      </p>
                    </article>
                  );
                })
              )}
            </div>

            {canEditStructural && addingAttack ? (
              <form
                onSubmit={handleAddAttack}
                className="dossier-surface mt-3 space-y-2.5 p-3.5"
              >
                <input
                  type="text"
                  value={newAttackName}
                  onChange={(e) => setNewAttackName(e.target.value)}
                  placeholder="Nome do ataque…"
                  aria-label="Nome do ataque"
                  className="dossier-input w-full rounded-[2px] px-2.5 py-1.5 text-[14px]"
                  required
                />
                <div className="grid grid-cols-3 gap-2">
                  <select
                    value={newAttackAttr}
                    onChange={(e) => setNewAttackAttr(e.target.value as AttributeKey)}
                    aria-label="Atributo do ataque"
                    className="dossier-input rounded-[2px] px-2 py-1.5 text-[13px]"
                  >
                    <option value="fisico">Físico</option>
                    <option value="mente">Mente</option>
                    <option value="emocao">Emoção</option>
                  </select>
                  <select
                    value={newAttackSkill}
                    onChange={(e) => setNewAttackSkill(e.target.value as SkillId)}
                    aria-label="Perícia do ataque"
                    className="dossier-input rounded-[2px] px-2 py-1.5 text-[13px]"
                  >
                    {SKILLS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={newAttackDamage}
                    onChange={(e) => setNewAttackDamage(e.target.value)}
                    placeholder="RA + 1"
                    aria-label="Fórmula de dano"
                    className="dossier-input rounded-[2px] px-2 py-1.5 text-[13px]"
                  />
                </div>
                <input
                  type="text"
                  value={newAttackDesc}
                  onChange={(e) => setNewAttackDesc(e.target.value)}
                  placeholder="Descrição e efeitos especiais…"
                  aria-label="Descrição do ataque"
                  className="dossier-input w-full rounded-[2px] px-2.5 py-1.5 text-[14px]"
                />
                <div className="flex justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => setAddingAttack(false)}
                    className="btn-ghost rounded-[2px] px-2.5 py-1 text-[13px]"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="btn-secondary rounded-[2px] px-3 py-1 text-[13px] font-medium"
                  >
                    Adicionar ataque
                  </button>
                </div>
              </form>
            ) : null}
          </section>
        </div>

        {/* COLUNA 2 (Centro — 4 col): Perícias Beta 1.2 como Tabela Editorial Limpa */}
        <section
          aria-labelledby="section-skills"
          className="min-w-0 lg:col-span-4 lg:border-x lg:border-line-subtle lg:px-6"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2
              id="section-skills"
              className="font-display text-[22px] font-semibold leading-tight text-ink"
            >
              Perícias
            </h2>
            <div className="inline-flex divide-x divide-line rounded-[2px] border border-line text-[13px]">
              <button
                type="button"
                onClick={() => setSkillFilter('all')}
                className={`px-2.5 py-1 font-medium ${
                  skillFilter === 'all'
                    ? 'bg-surface text-ink'
                    : 'bg-canvas text-ink-muted [@media(hover:hover)]:hover:text-ink'
                }`}
              >
                Todas (20)
              </button>
              <button
                type="button"
                onClick={() => setSkillFilter('trained')}
                className={`px-2.5 py-1 font-medium ${
                  skillFilter === 'trained'
                    ? 'bg-surface text-ink'
                    : 'bg-canvas text-ink-muted [@media(hover:hover)]:hover:text-ink'
                }`}
              >
                Treinadas
              </button>
            </div>
          </div>

          <div className="relative mt-3">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
            <input
              type="text"
              value={skillSearch}
              onChange={(e) => setSkillSearch(e.target.value)}
              placeholder="Filtrar perícia ou atributo…"
              aria-label="Filtrar perícias"
              className="dossier-input w-full rounded-[2px] py-1.5 pl-8 pr-3 text-[14px]"
            />
          </div>

          <div className="mt-3 overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead className="sr-only">
                <tr>
                  <th>Perícia</th>
                  <th>Atributo</th>
                  <th>Dado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-subtle">
                {filteredSkills.map((def) => {
                  const die = sheet.skills[def.id];
                  const attr = ATTRIBUTES[def.attribute];
                  const isTrained = die !== 'd4';
                  const specs =
                    def.id === 'aptidao'
                      ? sheet.aptitudes
                      : def.id === 'oficio'
                        ? sheet.crafts
                        : [];

                  return (
                    <tr key={def.id}>
                      <td colSpan={3} className="p-0">
                        <div className="flex items-center justify-between gap-2 py-1">
                          <button
                            type="button"
                            onClick={() => onOpenRoller(buildSkillRollDraft(sheet, def.id))}
                            title={`${def.desc} — Clique para rolar ${attr.label} (${sheet.attributes[def.attribute]}) + ${def.label} (${die})`}
                            className="group flex min-w-0 flex-1 items-center justify-between gap-2 rounded-[2px] px-1.5 py-1.5 text-left transition-colors duration-[120ms] [@media(hover:hover)]:hover:bg-surface-hover"
                          >
                            <span className="flex min-w-0 items-baseline gap-2">
                              <span
                                className={`truncate text-[14px] ${
                                  isTrained ? 'font-medium text-ink' : 'text-ink-muted'
                                }`}
                              >
                                {def.label}
                              </span>
                              <span className="shrink-0 text-[13px] tracking-[0.04em] text-ink-faint">
                                {attr.short}
                              </span>
                            </span>

                            <span className="flex shrink-0 items-center gap-2">
                              <span className="tabular-nums hidden text-[13px] text-ink-muted [@media(hover:hover)]:group-hover:inline">
                                {sheet.attributes[def.attribute]}+{die}
                              </span>
                              <span
                                className={`tabular-nums inline-flex min-w-[40px] items-center justify-center rounded-[2px] px-1.5 py-0.5 text-[13px] ${
                                  isTrained
                                    ? 'border border-line-strong bg-surface font-medium text-ink'
                                    : 'text-ink-muted'
                                }`}
                              >
                                {die}
                              </span>
                            </span>
                          </button>

                          {canEditStructural ? (
                            <select
                              value={die}
                              onChange={(e) =>
                                onUpdateFullSheet((prev) => ({
                                  ...prev,
                                  skills: {
                                    ...prev.skills,
                                    [def.id]: e.target.value as DieStep,
                                  },
                                }))
                              }
                              aria-label={`Editar dado de ${def.label}`}
                              className="dossier-input tabular-nums rounded-[2px] px-1.5 py-1 text-[13px]"
                            >
                              {DIE_STEPS.map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </select>
                          ) : null}
                        </div>

                        {/* Sub-itens de Aptidão e Ofício indentados com fio vertical 1px */}
                        {(def.id === 'aptidao' || def.id === 'oficio') &&
                        (specs.length > 0 || canEditStructural) ? (
                          <div className="mb-2 ml-3 space-y-0.5 border-l border-line pl-3">
                            {specs.map((spec, idx) => (
                              <div
                                key={`${spec.name}-${idx}`}
                                className="flex items-center justify-between gap-1.5"
                              >
                                <button
                                  type="button"
                                  onClick={() =>
                                    onOpenRoller({
                                      label: `${def.label}: ${spec.name} (Mente)`,
                                      dice: [sheet.attributes.mente, spec.die],
                                      useDreadDie: Boolean(sheet.dreadDie),
                                    })
                                  }
                                  className="flex min-w-0 flex-1 items-center justify-between rounded-[2px] px-1.5 py-1 text-[13px] text-ink-secondary transition-colors duration-[120ms] [@media(hover:hover)]:hover:bg-surface-hover [@media(hover:hover)]:hover:text-ink"
                                >
                                  <span className="truncate">{spec.name}</span>
                                  <span className="tabular-nums font-medium text-ink">
                                    {spec.die}
                                  </span>
                                </button>
                                {canEditStructural ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onUpdateFullSheet((prev) =>
                                        def.id === 'aptidao'
                                          ? {
                                              ...prev,
                                              aptitudes: prev.aptitudes.filter((_, i) => i !== idx),
                                            }
                                          : {
                                              ...prev,
                                              crafts: prev.crafts.filter((_, i) => i !== idx),
                                            }
                                      )
                                    }
                                    aria-label={`Remover ${spec.name}`}
                                    className="btn-ghost flex h-7 w-7 items-center justify-center rounded-[2px] text-ink-muted [@media(hover:hover)]:hover:text-crimson-text"
                                  >
                                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                                  </button>
                                ) : null}
                              </div>
                            ))}

                            {canEditStructural ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setAddingSpecKind(def.id === 'aptidao' ? 'aptitude' : 'craft')
                                }
                                className="btn-ghost inline-flex items-center gap-1 rounded-[2px] px-1.5 py-1 text-[13px] text-ink-muted"
                              >
                                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>
                                  Adicionar {def.id === 'aptidao' ? 'Aptidão' : 'Ofício'}
                                </span>
                              </button>
                            ) : null}
                          </div>
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mini-form para adicionar Aptidão / Ofício (DM) */}
          {canEditStructural && addingSpecKind ? (
            <form
              onSubmit={handleAddSpec}
              className="dossier-surface mt-3 flex items-center gap-1.5 p-2.5"
            >
              <input
                type="text"
                value={newSpecName}
                onChange={(e) => setNewSpecName(e.target.value)}
                placeholder={addingSpecKind === 'aptitude' ? 'Ex.: Folclore…' : 'Ex.: Alquimia…'}
                aria-label="Nome da especialização"
                className="dossier-input min-w-0 flex-1 rounded-[2px] px-2.5 py-1 text-[14px]"
                autoFocus
                required
              />
              <select
                value={newSpecDie}
                onChange={(e) => setNewSpecDie(e.target.value as DieStep)}
                aria-label="Dado da especialização"
                className="dossier-input tabular-nums rounded-[2px] px-2 py-1 text-[13px]"
              >
                {DIE_STEPS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                aria-label="Confirmar especialização"
                className="btn-secondary flex h-8 w-8 items-center justify-center rounded-[2px]"
              >
                <Check className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setAddingSpecKind(null)}
                aria-label="Cancelar"
                className="btn-ghost flex h-8 w-8 items-center justify-center rounded-[2px] text-ink-muted"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
          ) : null}
        </section>

        {/* COLUNA 3 (Direita — 4 col): Habilidades & Rituais + Equipamento & Cartas */}
        <div className="min-w-0 space-y-8 lg:col-span-4">
          {/* Habilidades e rituais */}
          <section aria-labelledby="section-abilities">
            <div className="flex items-baseline justify-between gap-2">
              <h2
                id="section-abilities"
                className="font-display text-[22px] font-semibold leading-tight text-ink"
              >
                Habilidades e rituais
              </h2>
              {canEditStructural ? (
                <button
                  type="button"
                  onClick={() => setAddingAbility((v) => !v)}
                  className="btn-ghost inline-flex items-center gap-1 rounded-[2px] px-2 py-1 text-[13px] text-ink-secondary"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Nova
                </button>
              ) : null}
            </div>

            <div className="mt-2 divide-y divide-line-subtle">
              {sheet.abilities.map((ab) => {
                const rollHint = parseAbilityRollHint(sheet, ab);
                return (
                  <article key={ab.id} className="py-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-[15px] font-medium text-ink">{ab.name}</h3>
                      <div className="flex shrink-0 items-center gap-1.5">
                        {ab.costPd !== undefined && ab.costPd > 0 ? (
                          <button
                            type="button"
                            disabled={!canEditOperational || sheet.pd.current < ab.costPd}
                            onClick={() => handleSpendPd(ab.costPd!)}
                            title={
                              canEditOperational
                                ? `Gastar ${ab.costPd} PD agora`
                                : `Custo: ${ab.costPd} PD`
                            }
                            className="tabular-nums rounded-[2px] border border-valgris-line bg-valgris-wash px-2 py-0.5 text-[13px] font-medium text-valgris-bright disabled:cursor-default disabled:opacity-45"
                          >
                            −{ab.costPd} PD
                          </button>
                        ) : null}
                        {rollHint ? (
                          <button
                            type="button"
                            onClick={() => onOpenRoller(rollHint)}
                            title={`Rolar ${rollHint.dice.join(' + ')}`}
                            className="btn-secondary inline-flex items-center gap-1 rounded-[2px] px-2 py-0.5 text-[13px]"
                          >
                            <Dices className="h-3.5 w-3.5 text-crimson-text" aria-hidden="true" />
                            <span>Rolar</span>
                          </button>
                        ) : null}
                        {canEditStructural ? (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateFullSheet((prev) => ({
                                ...prev,
                                abilities: prev.abilities.filter((a) => a.id !== ab.id),
                              }))
                            }
                            aria-label={`Remover habilidade ${ab.name}`}
                            className="btn-ghost flex h-7 w-7 items-center justify-center rounded-[2px] text-ink-muted [@media(hover:hover)]:hover:text-crimson-text"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        ) : null}
                      </div>
                    </div>
                    <p className="mt-1.5 max-w-[64ch] text-[14px] leading-[1.55] text-ink-secondary">
                      <InlineMarkdown text={ab.desc} />
                    </p>
                  </article>
                );
              })}

              {/* Rituais vinculados (via Cartas) */}
              {ritualCards.map((card) => {
                const elem = ELEMENTS[card.elemento];
                const dtMatch = card.dt?.match(/\d+/);
                const costMatch = card.custo?.match(/(\d+)\s*PD/i);
                const pdCost = costMatch ? Number(costMatch[1]) : 0;
                return (
                  <article
                    key={card.id}
                    className="border-l-2 py-3.5 pl-3"
                    style={{ borderLeftColor: elem.color }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <BookOpen className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
                          <h3 className="text-[15px] font-medium text-ink">{card.titulo}</h3>
                        </div>
                        <div className="mt-0.5 text-[13px] text-ink-muted">
                          {elem.label}
                          {card.circulo ? ` · ${card.circulo}` : ''}
                          {card.execucao ? ` · ${card.execucao}` : ''}
                          {card.alcance ? ` · ${card.alcance}` : ''}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        {pdCost > 0 ? (
                          <button
                            type="button"
                            disabled={!canEditOperational || sheet.pd.current < pdCost}
                            onClick={() => handleSpendPd(pdCost)}
                            className="tabular-nums rounded-[2px] border border-valgris-line bg-valgris-wash px-2 py-0.5 text-[13px] font-medium text-valgris-bright disabled:opacity-45"
                          >
                            −{pdCost} PD
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={() =>
                            onOpenRoller({
                              label: `Ritual: ${card.titulo} (Mente + Bruxaria)`,
                              dice: [sheet.attributes.mente, sheet.skills.bruxaria],
                              dt: dtMatch ? Number(dtMatch[0]) : 7,
                              useDreadDie: Boolean(sheet.dreadDie),
                            })
                          }
                          className="btn-secondary inline-flex items-center gap-1 rounded-[2px] px-2 py-0.5 text-[13px]"
                        >
                          <Dices className="h-3.5 w-3.5 text-crimson-text" aria-hidden="true" />
                          <span>Conjurar</span>
                        </button>
                      </div>
                    </div>
                    <p className="mt-1.5 max-w-[64ch] text-[14px] leading-[1.55] text-ink-secondary">
                      <InlineMarkdown text={card.efeito} />
                    </p>
                  </article>
                );
              })}

              {sheet.abilities.length === 0 && ritualCards.length === 0 ? (
                <p className="py-3 text-[14px] text-ink-muted">Nenhuma habilidade registrada.</p>
              ) : null}
            </div>

            {canEditStructural && addingAbility ? (
              <form
                onSubmit={handleAddAbility}
                className="dossier-surface mt-3 space-y-2.5 p-3.5"
              >
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={newAbilityName}
                    onChange={(e) => setNewAbilityName(e.target.value)}
                    placeholder="Nome da habilidade…"
                    aria-label="Nome da habilidade"
                    className="dossier-input col-span-2 rounded-[2px] px-2.5 py-1.5 text-[14px]"
                    required
                  />
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={20}
                    value={newAbilityCost}
                    onChange={(e) => setNewAbilityCost(e.target.value)}
                    placeholder="PD"
                    aria-label="Custo em PD"
                    className="dossier-input tabular-nums rounded-[2px] px-2.5 py-1.5 text-[14px]"
                  />
                </div>
                <textarea
                  rows={2}
                  value={newAbilityDesc}
                  onChange={(e) => setNewAbilityDesc(e.target.value)}
                  placeholder="Descrição mecânica…"
                  aria-label="Descrição da habilidade"
                  className="dossier-input w-full rounded-[2px] px-2.5 py-1.5 text-[14px]"
                />
                <div className="flex justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => setAddingAbility(false)}
                    className="btn-ghost rounded-[2px] px-2.5 py-1 text-[13px]"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="btn-secondary rounded-[2px] px-3 py-1 text-[13px] font-medium"
                  >
                    Adicionar habilidade
                  </button>
                </div>
              </form>
            ) : null}
          </section>

          {/* Equipamento, Carga & Cartas Vinculadas */}
          <section
            aria-labelledby="section-equipment"
            className="border-t border-line-strong pt-6"
          >
            <div className="flex items-baseline justify-between gap-2">
              <h2
                id="section-equipment"
                className="font-display text-[22px] font-semibold leading-tight text-ink"
              >
                Equipamento e cartas
              </h2>
              {canEditStructural ? (
                <button
                  type="button"
                  onClick={() => setLinkingCard((v) => !v)}
                  className="btn-ghost inline-flex items-center gap-1 rounded-[2px] px-2 py-1 text-[13px] text-ink-secondary"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Vincular carta
                </button>
              ) : null}
            </div>

            {/* Notas de equipamento (botão semântico quando editável) */}
            <div className="mt-3">
              {editingEquipment ? (
                <div className="space-y-2">
                  <textarea
                    rows={3}
                    value={equipmentDraft}
                    onChange={(e) => setEquipmentDraft(e.target.value)}
                    aria-label="Anotações de equipamento"
                    className="dossier-input w-full rounded-[2px] px-3 py-2 text-[14px]"
                    placeholder="Itens carregados, armas, mantimentos…"
                    autoFocus
                  />
                  <div className="flex justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditingEquipment(false)}
                      className="btn-ghost rounded-[2px] px-2.5 py-1 text-[13px]"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateOperational({ equipmentNotes: equipmentDraft });
                        setEditingEquipment(false);
                      }}
                      className="btn-secondary rounded-[2px] px-3 py-1 text-[13px] font-medium"
                    >
                      Salvar notas
                    </button>
                  </div>
                </div>
              ) : canEditOperational ? (
                <button
                  type="button"
                  onClick={() => {
                    setEquipmentDraft(sheet.equipmentNotes);
                    setEditingEquipment(true);
                  }}
                  title="Clique para editar anotações de equipamento"
                  className="w-full rounded-[2px] border border-line-subtle bg-surface/60 p-3 text-left text-[14px] leading-[1.55] text-ink-secondary [@media(hover:hover)]:hover:border-line-strong"
                >
                  {sheet.equipmentNotes ? (
                    <InlineMarkdown text={sheet.equipmentNotes} />
                  ) : (
                    <span className="italic text-ink-muted">
                      Clique para anotar equipamentos carregados…
                    </span>
                  )}
                </button>
              ) : (
                <div className="border-b border-line-subtle pb-3 text-[14px] leading-[1.55] text-ink-secondary">
                  {sheet.equipmentNotes ? (
                    <InlineMarkdown text={sheet.equipmentNotes} />
                  ) : (
                    <span className="italic text-ink-muted">Sem notas de equipamento.</span>
                  )}
                </div>
              )}
            </div>

            {/* Seletor DM de vínculo de cartas */}
            {canEditStructural && linkingCard ? (
              <div className="dossier-surface mt-3 p-3">
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="text"
                    value={cardLinkSearch}
                    onChange={(e) => setCardLinkSearch(e.target.value)}
                    placeholder="Buscar carta de item ou ritual…"
                    aria-label="Buscar carta para vincular"
                    className="dossier-input min-w-0 flex-1 rounded-[2px] px-2.5 py-1 text-[14px]"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => setLinkingCard(false)}
                    aria-label="Fechar busca de cartas"
                    className="btn-ghost flex h-8 w-8 shrink-0 items-center justify-center rounded-[2px] text-ink-muted"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                <div className="mt-2 max-h-44 divide-y divide-line-subtle overflow-y-auto">
                  {linkableCards.map((c) => {
                    const assigned = sheet.assignedCardIds.includes(c.id);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => handleToggleAssignedCard(c.id)}
                        className={`flex w-full items-center justify-between gap-2 px-2 py-1.5 text-left text-[13px] ${
                          assigned
                            ? 'bg-surface-hover font-medium text-ink'
                            : 'text-ink-secondary [@media(hover:hover)]:hover:bg-surface-hover'
                        }`}
                      >
                        <span className="truncate">{c.titulo}</span>
                        <span className="shrink-0 text-[13px] text-brass">
                          {assigned ? 'Vinculada ✓' : '+ Vincular'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {/* Cartas atribuídas ao PJ (separadas por fio 1px, sem subcards) */}
            <div className="mt-3 divide-y divide-line-subtle">
              {personalCards.map((card) => {
                const maxCharges = getCardMaxCharges(card);
                const used = getCardChargesUsed(sheet, card);
                const elem = ELEMENTS[card.elemento];
                const depleted = maxCharges > 0 && used >= maxCharges;

                return (
                  <div
                    key={card.id}
                    className={`border-l-2 py-3 pl-3 ${depleted ? 'opacity-60' : ''}`}
                    style={{ borderLeftColor: elem.color }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-baseline gap-1.5">
                          <span className="truncate text-[14px] font-medium text-ink">
                            {card.titulo}
                          </span>
                          {card.cargas === 'unico' ? (
                            <span className="text-[13px] text-ink-muted">(1 uso)</span>
                          ) : null}
                        </div>
                        {card.custo ? (
                          <div className="text-[13px] text-ink-muted">
                            <InlineMarkdown text={card.custo} />
                          </div>
                        ) : null}
                      </div>

                      {/* Bolinhas de carga clicáveis ○ ○ ○ (0ms) */}
                      {maxCharges > 0 ? (
                        <div
                          className="flex shrink-0 items-center gap-1.5 pt-0.5"
                          role="group"
                          aria-label={`Cargas de ${card.titulo}`}
                        >
                          {Array.from({ length: maxCharges }, (_, idx) => {
                            const spent = idx < used;
                            return (
                              <button
                                key={idx}
                                type="button"
                                disabled={!canEditOperational}
                                onClick={() => handleToggleCardCharge(card, idx)}
                                title={
                                  canEditOperational
                                    ? spent
                                      ? 'Carga gasta — clique para restaurar'
                                      : 'Carga disponível — clique para gastar'
                                    : undefined
                                }
                                aria-label={`Carga ${idx + 1} de ${maxCharges} (${spent ? 'gasta' : 'disponível'})`}
                                aria-pressed={spent}
                                className={`h-4 w-4 rounded-full border ${
                                  spent
                                    ? 'border-ink bg-ink'
                                    : 'border-line-strong bg-transparent [@media(hover:hover)]:hover:border-ink'
                                } ${canEditOperational ? 'cursor-pointer' : 'cursor-default'}`}
                              />
                            );
                          })}
                        </div>
                      ) : null}
                    </div>
                    <p className="mt-1 max-w-[64ch] text-[14px] leading-[1.55] text-ink-secondary">
                      <InlineMarkdown text={card.efeito} />
                    </p>
                  </div>
                );
              })}

              {personalCards.length === 0 ? (
                <p className="py-3 text-[14px] text-ink-muted">
                  Nenhuma carta atribuída a este personagem.
                </p>
              ) : null}
            </div>

            {/* Grupo e Tesouro */}
            <div className="mt-4 border-t border-line pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
                <span className="font-medium text-ink">Grupo e tesouro</span>
                <span className="tabular-nums inline-flex items-center gap-2 text-ink-secondary">
                  <Coins className="h-3.5 w-3.5 text-brass" aria-hidden="true" />
                  <span>{pluralize(resources.silver, 'prata', 'pratas')}</span>
                  <span className="text-ink-faint" aria-hidden="true">·</span>
                  <span>{pluralize(resources.balms, 'bálsamo', 'bálsamos')}</span>
                </span>
              </div>

              {partyCards.length > 0 ? (
                <div className="mt-2 divide-y divide-line-subtle">
                  {partyCards.map((card) => {
                    const maxCharges = getCardMaxCharges(card);
                    const used = getCardChargesUsed(sheet, card);
                    return (
                      <div
                        key={card.id}
                        className="flex items-center justify-between gap-3 py-2 text-[13px]"
                      >
                        <div className="min-w-0 flex-1">
                          <span className="font-medium text-ink">{card.titulo}</span>
                          <p className="truncate text-[13px] text-ink-muted">
                            <InlineMarkdown text={card.efeito} />
                          </p>
                        </div>
                        {maxCharges > 0 ? (
                          <div className="flex shrink-0 items-center gap-1.5">
                            {Array.from({ length: maxCharges }, (_, idx) => {
                              const spent = idx < used;
                              return (
                                <button
                                  key={idx}
                                  type="button"
                                  disabled={!canEditOperational}
                                  onClick={() => handleToggleCardCharge(card, idx)}
                                  aria-label={`Carga ${idx + 1} de ${card.titulo}`}
                                  aria-pressed={spent}
                                  className={`h-4 w-4 rounded-full border ${
                                    spent
                                      ? 'border-brass bg-brass'
                                      : 'border-line-strong bg-transparent [@media(hover:hover)]:hover:border-brass'
                                  }`}
                                />
                              );
                            })}
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              ) : null}
            </div>
          </section>
        </div>
      </div>

      {/* Rodapé de referência OP2 (>= 13px) */}
      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-line-subtle pt-4 text-[13px] text-ink-muted">
        <span>
          Passos OP2:{' '}
          {(['d4', 'd6', 'd8', 'd10', 'd12'] as DieStep[])
            .map((s) => `${s} ${DIE_LEVEL_LABELS[s].split('/')[0].trim()}`)
            .join(' · ')}
        </span>
        <span>Clique em qualquer atributo, perícia ou ataque para rolar</span>
      </footer>
    </div>
  );
};
