import { clamp } from '../../lib/math';
import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  EyeOff,
  GitBranchPlus,
  HelpCircle,
  Lock,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { REQUIREMENT_KIND_LABELS } from '../../lib/castle-requirements';
import type {
  CastleNode,
  CastleNodeBranch,
  CastleRequirement,
  CastleRequirementKind,
  CastleNodeStatus,
  ElementType,
} from '../../types';
import { CASTLE_ICON_OPTIONS, CastleEngravedIcon } from './CastleIcons';
import {
  BRANCH_LABELS,
  ELEMENT_LABELS,
  STATUS_LABELS,
  STATUS_ORDER,
  type DisplayCastleNode,
} from './castleUtils';

export interface CastleDmDrawerProps {
  node: DisplayCastleNode | null;
  allNodes: DisplayCastleNode[];
  onClose: () => void;
  onSaveNode: (updated: CastleNode) => void;
  onAddChildNode: (parentNode: DisplayCastleNode) => void;
  onDeleteNode: (node: DisplayCastleNode) => void;
  /** Marca ou desmarca um requisito (com a mesma regra de estado da lâmina) */
  onToggleRequirement?: (node: DisplayCastleNode, requirementId: string) => void;
}

const STATUSES: readonly CastleNodeStatus[] = STATUS_ORDER;
const BRANCHES: readonly CastleNodeBranch[] = [
  'nucleo',
  'sustento',
  'guerra',
  'arcano',
  'abrigo',
  'contatos',
] as const;
const ELEMENTS: readonly ElementType[] = [
  'mundano',
  'conhecimento',
  'sangue',
  'morte',
  'energia',
  'medo',
] as const;

function toDraftNode(node: DisplayCastleNode | null): CastleNode | null {
  if (!node) return null;
  return {
    id: node.id,
    title: node.title,
    subtitle: node.subtitle ?? '',
    branch: node.branch,
    icon: node.icon,
    status: node.status,
    level: node.level,
    parentIds: [...node.parentIds],
    position: { ...node.position },
    costSilver: node.costSilver,
    costText: node.costText,
    description: node.description,
    benefit: node.benefit,
    prepAdvantage: node.prepAdvantage,
    resident: node.resident ?? '',
    element: node.element ?? 'mundano',
    secretNotes: node.secretNotes ?? '',
    requirements: node.requirements ? node.requirements.map((r) => ({ ...r })) : undefined,
    upkeep: node.upkeep ?? '',
    stalled: node.stalled,
  };
}

export const CastleDmDrawer: React.FC<CastleDmDrawerProps> = ({
  node,
  allNodes,
  onClose,
  onSaveNode,
  onAddChildNode,
  onDeleteNode,
  onToggleRequirement,
}) => {
  const [draft, setDraft] = useState<CastleNode | null>(() => toDraftNode(node));
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [newReq, setNewReq] = useState<{ kind: CastleRequirementKind; label: string; silver: string }>({
    kind: 'material',
    label: '',
    silver: '',
  });

  useEffect(() => {
    setDraft(toDraftNode(node));
    setConfirmDelete(false);
  }, [node]);

  if (!node || !draft) return null;

  const isRoot = node.parentIds.length === 0 && node.branch === 'nucleo';
  const candidateParents = allNodes.filter((n) => n.id !== node.id);

  const commitPatch = (patch: Partial<CastleNode>) => {
    const next: CastleNode = {
      ...draft,
      ...patch,
      subtitle: (patch.subtitle !== undefined ? patch.subtitle : draft.subtitle) || undefined,
      resident: (patch.resident !== undefined ? patch.resident : draft.resident) || undefined,
      secretNotes:
        (patch.secretNotes !== undefined ? patch.secretNotes : draft.secretNotes) || undefined,
      upkeep: (patch.upkeep !== undefined ? patch.upkeep : draft.upkeep) || undefined,
      stalled: (patch.stalled !== undefined ? patch.stalled : draft.stalled) || undefined,
    };
    if (next.requirements && next.requirements.length === 0) next.requirements = undefined;
    setDraft({
      ...next,
      subtitle: next.subtitle ?? '',
      resident: next.resident ?? '',
      secretNotes: next.secretNotes ?? '',
      upkeep: next.upkeep ?? '',
    });
    onSaveNode(next);
  };

  const requirements = draft.requirements ?? [];
  const metById = new Map((node.requirementView?.items ?? []).map((r) => [r.id, r.met]));

  const addRequirement = () => {
    const label = newReq.label.trim();
    if (!label) return;
    const silver = Number.parseInt(newReq.silver, 10);
    const used = new Set(requirements.map((r) => r.id));
    let n = requirements.length + 1;
    while (used.has(`req-${n}`)) n += 1;
    const req: CastleRequirement = { id: `req-${n}`, kind: newReq.kind, label };
    if (Number.isFinite(silver) && silver >= 0) req.silver = silver;
    commitPatch({ requirements: [...requirements, req] });
    setNewReq({ kind: newReq.kind, label: '', silver: '' });
  };

  const handleToggleParent = (parentId: string) => {
    const exists = draft.parentIds.includes(parentId);
    const nextParents = exists
      ? draft.parentIds.filter((id) => id !== parentId)
      : [...draft.parentIds, parentId];
    commitPatch({ parentIds: nextParents });
  };

  const nudgePosition = (dx: number, dy: number) => {
    commitPatch({
      position: {
        x: clamp(draft.position.x + dx, -560, 560),
        y: clamp(draft.position.y + dy, -290, 290),
      },
    });
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    commitPatch({});
  };

  return (
    <aside
      aria-label="Painel do Mestre — Editar nó do Castelo"
      data-testid="castle-dm-drawer"
      className="z-panel fixed inset-y-0 right-0 z-40 flex w-full max-w-[404px] flex-col border-y-0 border-r-0 lg:static lg:z-20 lg:max-h-[calc(100dvh-6.75rem)] lg:w-[396px] lg:shrink-0"
      style={{ overscrollBehavior: 'contain' }}
    >
      {/* Cabeçalho Zine */}
      <div className="flex items-start justify-between gap-2 border-b-[3px] border-z-rule px-4 py-3.5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-[13px] leading-tight">
            <span className="z-tag text-[13px]">Editor do Mestre</span>
            {draft.status === 'locked' || draft.status === 'unknown' ? (
              <span className="inline-flex items-center gap-1 font-anton text-[13px] text-z-app2">
                <EyeOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {STATUS_LABELS[draft.status]}
              </span>
            ) : null}
          </div>
          <h2 className="mt-1.5 truncate font-gothic text-[28px] leading-none text-z-paper">
            {draft.title || 'Sem título'}
          </h2>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar editor do nó"
          className="z-z-btn-ghost inline-flex h-8 w-8 shrink-0 items-center justify-center p-0"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Formulário rolável (overscroll-behavior: contain, sem caixas aninhadas) */}
      <form
        onSubmit={handleSubmit}
        className="flex-1 space-y-4 overflow-y-auto px-4 py-4 text-[13px]"
        style={{ overscrollBehavior: 'contain' }}
      >
        {/* Alternador de estado em 1 clique — segmento plano de 1px */}
        <div>
          <span className="block text-[13px] font-medium text-ink-muted">
            Estado do nó
          </span>
          <div className="mt-1.5 flex flex-wrap gap-1.5" role="group" aria-label="Estado do nó">
            {STATUSES.map((status) => {
              const active = draft.status === status;
              return (
                <button
                  key={status}
                  type="button"
                  data-testid={`dm-status-btn-${status}`}
                  onClick={() => commitPatch({ status })}
                  aria-pressed={active}
                  className={`inline-flex items-center justify-center gap-1.5 border-[2px] px-2.5 py-1.5 text-[13px] font-medium ${
                    active
                      ? status === 'locked' || status === 'unknown'
                        ? 'border-z-app2 bg-z-app2 text-z-black'
                        : 'border-z-app bg-z-app text-z-black'
                      : 'border-z-rule bg-z-black text-z-ink3 hover:text-z-paper'
                  }`}
                >
                  {status === 'locked' ? <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> : null}
                  {status === 'unknown' ? (
                    <HelpCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  ) : null}
                  <span>{STATUS_LABELS[status]}</span>
                </button>
              );
            })}
          </div>
          {draft.status === 'locked' ? (
            <p className="mt-1.5 text-[13px] text-brass">
              Jogadores verão apenas a silhueta escura e o aviso “Necessário desbloquear”.
            </p>
          ) : draft.status === 'unknown' ? (
            <p className="mt-1.5 text-[13px] text-brass">
              Jogadores verão só um “?”: a melhoria é revelada depois de conversarem com um NPC.
            </p>
          ) : draft.status === 'building' ? (
            <p className="mt-1.5 text-[13px] text-ink-muted">
              Jogadores veem a ala e o que ela libera, mas o benefício só vale em “Ativa”.
            </p>
          ) : null}
        </div>

        {/* Título e subtítulo */}
        <div className="space-y-3 border-t border-line-subtle pt-3.5">
          <label className="block">
            <span className="text-[13px] font-medium text-ink-muted">Título</span>
            <input
              type="text"
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              onBlur={() => commitPatch({})}
              className="z-input mt-1 w-full px-2.5 py-2 text-[14px]"
            />
          </label>

          <label className="block">
            <span className="text-[13px] font-medium text-ink-muted">Subtítulo</span>
            <input
              type="text"
              value={draft.subtitle ?? ''}
              onChange={(e) => setDraft({ ...draft, subtitle: e.target.value })}
              onBlur={() => commitPatch({})}
              placeholder="Ex.: Arrumada por Pierre…"
              className="z-input mt-1 w-full px-2.5 py-2 text-[14px]"
            />
          </label>
        </div>

        {/* Ramo e Elemento */}
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="text-[13px] font-medium text-ink-muted">Ramo</span>
            <select
              value={draft.branch}
              onChange={(e) => commitPatch({ branch: e.target.value as CastleNodeBranch })}
              className="z-input mt-1 w-full px-2.5 py-2 text-[14px]"
            >
              {BRANCHES.map((branch) => (
                <option key={branch} value={branch}>
                  {BRANCH_LABELS[branch]}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-[13px] font-medium text-ink-muted">Elemento</span>
            <select
              value={draft.element ?? 'mundano'}
              onChange={(e) => commitPatch({ element: e.target.value as ElementType })}
              className="z-input mt-1 w-full px-2.5 py-2 text-[14px]"
            >
              {ELEMENTS.map((elem) => (
                <option key={elem} value={elem}>
                  {ELEMENT_LABELS[elem]}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Seletor visual de emblema gravado */}
        <div className="border-t border-line-subtle pt-3.5">
          <span className="block text-[13px] font-medium text-ink-muted">Emblema gravado</span>
          <div className="mt-2 grid grid-cols-6 gap-1.5">
            {CASTLE_ICON_OPTIONS.map((opt) => {
              const selected = draft.icon === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  title={opt.label}
                  aria-label={opt.label}
                  onClick={() => commitPatch({ icon: opt.id })}
                  className={`flex h-10 items-center justify-center border ${
                    selected
                      ? 'border-valgris-bright bg-valgris-wash'
                      : 'border-line bg-void hover:border-line-strong'
                  }`}
                >
                  <svg width="26" height="26" viewBox="-26 -26 52 52" aria-hidden="true">
                    <CastleEngravedIcon icon={opt.id} status="active" size={40} />
                  </svg>
                </button>
              );
            })}
          </div>
        </div>

        {/* Custos */}
        <div className="grid grid-cols-3 gap-2.5 border-t border-line-subtle pt-3.5">
          <label className="block">
            <span className="text-[13px] font-medium text-ink-muted">Pratas</span>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              value={draft.costSilver ?? 0}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  costSilver: Math.max(0, Number.parseInt(e.target.value || '0', 10) || 0),
                })
              }
              onBlur={() => commitPatch({})}
              className="z-input mt-1 w-full px-2.5 py-2 text-[14px] tabular-nums"
            />
          </label>

          <label className="col-span-2 block">
            <span className="text-[13px] font-medium text-ink-muted">Custo (Prata ou RP)</span>
            <input
              type="text"
              value={draft.costText}
              onChange={(e) => setDraft({ ...draft, costText: e.target.value })}
              onBlur={() => commitPatch({})}
              className="z-input mt-1 w-full px-2.5 py-2 text-[14px]"
            />
          </label>
        </div>

        {/* Requisitos da obra */}
        <div className="border-t border-line-subtle pt-3.5" data-testid="dm-requirements">
          <span className="block text-[13px] font-medium text-ink-muted">Requisitos da obra</span>
          {requirements.length > 0 ? (
            <ul className="mt-1.5 space-y-1">
              {requirements.map((req) => {
                const met = metById.get(req.id) ?? Boolean(req.done);
                return (
                  <li key={req.id} className="flex items-start gap-2">
                    <input
                      type="checkbox"
                      checked={met}
                      disabled={req.kind === 'ala' || !onToggleRequirement}
                      onChange={() => onToggleRequirement?.(node, req.id)}
                      aria-label={`${req.label}: ${met ? 'pronto' : 'falta'}`}
                      className="mt-1 h-4 w-4 shrink-0 accent-z-app"
                    />
                    <span className="min-w-0 flex-1 text-[13px] text-z-paper">
                      {req.label}
                      <span className="text-z-ink3">
                        {' · '}
                        {REQUIREMENT_KIND_LABELS[req.kind]}
                        {req.kind === 'ala'
                          ? ''
                          : typeof req.silver === 'number'
                            ? ` · ${req.silver} ${req.silver === 1 ? 'prata' : 'pratas'}`
                            : ' · não se compra'}
                      </span>
                    </span>
                    <button
                      type="button"
                      aria-label={`Tirar requisito ${req.label}`}
                      onClick={() => commitPatch({ requirements: requirements.filter((r) => r.id !== req.id) })}
                      className="z-btn-ghost inline-flex h-6 w-6 shrink-0 items-center justify-center p-0"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-1 text-[13px] text-z-ink3">Sem requisitos: a ala sai só pela prata.</p>
          )}
          <div className="mt-2 grid grid-cols-[auto_1fr_4rem_auto] items-end gap-1.5">
            <label className="block">
              <span className="sr-only">Tipo do requisito</span>
              <select
                value={newReq.kind}
                onChange={(e) => setNewReq({ ...newReq, kind: e.target.value as CastleRequirementKind })}
                className="z-input px-1.5 py-1.5 text-[13px]"
              >
                {(['ferramenta', 'material', 'mao-de-obra'] as const).map((k) => (
                  <option key={k} value={k}>
                    {REQUIREMENT_KIND_LABELS[k]}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="sr-only">Nome do requisito</span>
              <input
                type="text"
                value={newReq.label}
                onChange={(e) => setNewReq({ ...newReq, label: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addRequirement();
                  }
                }}
                placeholder="Ex.: Sementes"
                className="z-input w-full px-2 py-1.5 text-[13px]"
              />
            </label>
            <label className="block">
              <span className="sr-only">Preço em prata (vazio: não se compra)</span>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                value={newReq.silver}
                onChange={(e) => setNewReq({ ...newReq, silver: e.target.value })}
                placeholder="prata"
                className="z-input w-full px-2 py-1.5 text-[13px] tabular-nums"
              />
            </label>
            <button type="button" onClick={addRequirement} className="z-btn ctl-sm">
              Pôr
            </button>
          </div>
        </div>

        {/* Reposição e parada */}
        <div className="space-y-2">
          <label className="block">
            <span className="text-[13px] font-medium text-ink-muted">Reposição (o que gasta ao usar)</span>
            <input
              type="text"
              value={draft.upkeep ?? ''}
              onChange={(e) => setDraft({ ...draft, upkeep: e.target.value })}
              onBlur={() => commitPatch({})}
              placeholder="Ex.: sementes depois de cada colheita"
              className="z-input mt-1 w-full px-2.5 py-2 text-[14px]"
            />
          </label>
          <label className="flex items-center gap-2 text-[13px] text-z-paper">
            <input
              type="checkbox"
              checked={Boolean(draft.stalled)}
              onChange={(e) => commitPatch({ stalled: e.target.checked })}
              className="h-4 w-4 accent-z-app2"
            />
            Parada: falta repor (sem benefício nem Preparo)
          </label>
        </div>

        {/* Textos descritivos */}
        <label className="block">
          <span className="text-[13px] font-medium text-ink-muted">Descrição / prévia</span>
          <textarea
            rows={2}
            value={draft.description}
            onChange={(e) => setDraft({ ...draft, description: e.target.value })}
            onBlur={() => commitPatch({})}
            className="z-input mt-1 w-full px-2.5 py-2 text-[14px]"
          />
        </label>

        <label className="block">
          <span className="text-[13px] font-medium text-ink-muted">
            Benefício permanente no Castelo
          </span>
          <textarea
            rows={2}
            value={draft.benefit}
            onChange={(e) => setDraft({ ...draft, benefit: e.target.value })}
            onBlur={() => commitPatch({})}
            className="z-input mt-1 w-full px-2.5 py-2 text-[14px]"
          />
        </label>

        <label className="block">
          <span className="text-[13px] font-medium text-ink-muted">
            Vantagem de preparação (1x/jornada)
          </span>
          <textarea
            rows={2}
            value={draft.prepAdvantage}
            onChange={(e) => setDraft({ ...draft, prepAdvantage: e.target.value })}
            onBlur={() => commitPatch({})}
            className="z-input mt-1 w-full px-2.5 py-2 text-[14px]"
          />
        </label>

        <label className="block">
          <span className="text-[13px] font-medium text-ink-muted">
            Morador ou contato residente
          </span>
          <input
            type="text"
            value={draft.resident ?? ''}
            onChange={(e) => setDraft({ ...draft, resident: e.target.value })}
            onBlur={() => commitPatch({})}
            placeholder="Ex.: Gautier, o Carvoeiro…"
            className="z-input mt-1 w-full px-2.5 py-2 text-[14px]"
          />
        </label>

        {/* Notas secretas do DM */}
        <label className="block border-l-2 border-brass pl-3">
          <span className="text-[13px] font-medium text-brass">Notas secretas (Somente DM)</span>
          <textarea
            rows={2}
            value={draft.secretNotes ?? ''}
            onChange={(e) => setDraft({ ...draft, secretNotes: e.target.value })}
            onBlur={() => commitPatch({})}
            placeholder="Nunca exibidas para jogadores…"
            className="z-input mt-1 w-full border-brass-line px-2.5 py-2 text-[14px]"
          />
        </label>

        {/* Posição e Nós Pais — direto com fio superior 1px (sem subcard aninhado) */}
        <div className="border-t border-line-subtle pt-3.5">
          <span className="block text-[13px] font-medium text-ink-muted">
            Posição na árvore radial
          </span>
          <div className="mt-2 flex items-center gap-2">
            <label className="flex flex-1 items-center gap-1.5">
              <span className="text-ink-muted">X</span>
              <input
                type="number"
                inputMode="numeric"
                value={draft.position.x}
                onChange={(e) =>
                  commitPatch({
                    position: {
                      ...draft.position,
                      x: Number.parseInt(e.target.value || '0', 10) || 0,
                    },
                  })
                }
                className="z-input w-full px-2 py-1.5 text-[14px] tabular-nums"
              />
            </label>
            <label className="flex flex-1 items-center gap-1.5">
              <span className="text-ink-muted">Y</span>
              <input
                type="number"
                inputMode="numeric"
                value={draft.position.y}
                onChange={(e) =>
                  commitPatch({
                    position: {
                      ...draft.position,
                      y: Number.parseInt(e.target.value || '0', 10) || 0,
                    },
                  })
                }
                className="z-input w-full px-2 py-1.5 text-[14px] tabular-nums"
              />
            </label>
            <div className="flex items-center divide-x divide-line border border-line bg-void">
              <button
                type="button"
                aria-label="Mover nó para esquerda"
                onClick={() => nudgePosition(-25, 0)}
                className="inline-flex h-8 w-7 items-center justify-center text-ink-secondary hover:bg-surface-hover hover:text-ink"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label="Mover nó para cima"
                onClick={() => nudgePosition(0, -25)}
                className="inline-flex h-8 w-7 items-center justify-center text-ink-secondary hover:bg-surface-hover hover:text-ink"
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label="Mover nó para baixo"
                onClick={() => nudgePosition(0, 25)}
                className="inline-flex h-8 w-7 items-center justify-center text-ink-secondary hover:bg-surface-hover hover:text-ink"
              >
                <ArrowDown className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label="Mover nó para direita"
                onClick={() => nudgePosition(25, 0)}
                className="inline-flex h-8 w-7 items-center justify-center text-ink-secondary hover:bg-surface-hover hover:text-ink"
              >
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {!isRoot && candidateParents.length > 0 ? (
            <div className="mt-3">
              <span className="block text-[13px] font-medium text-ink-muted">
                Conectado a (nós pais)
              </span>
              <div className="mt-1.5 flex max-h-28 flex-wrap gap-1.5 overflow-y-auto">
                {candidateParents.map((parent) => {
                  const linked = draft.parentIds.includes(parent.id);
                  return (
                    <button
                      key={parent.id}
                      type="button"
                      onClick={() => handleToggleParent(parent.id)}
                      className={`border px-2 py-1 text-[13px] ${
                        linked
                          ? 'border-valgris-line bg-valgris-wash text-valgris-bright'
                          : 'border-line bg-void text-ink-muted hover:border-line-strong hover:text-ink'
                      }`}
                    >
                      {parent.title}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>

        {/* Ações estruturais: 1 botão primário + secundários */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3.5">
          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="z-btn-primary ctl-lg gap-1.5"
            >
              <Save className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Salvar nó</span>
            </button>

            <button
              type="button"
              onClick={() => onAddChildNode(node)}
              className="z-btn ctl-lg gap-1.5"
            >
              <GitBranchPlus className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
              <span>Adicionar ramo</span>
            </button>
          </div>

          {!isRoot ? (
            <div>
              {confirmDelete ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onDeleteNode(node)}
                    className="border border-crimson-line bg-crimson-wash px-2.5 py-1.5 text-[13px] font-medium text-crimson-text hover:bg-crimson hover:text-crimson-ink"
                  >
                    Confirmar
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="z-btn-ghost ctl-md text-ink-muted"
                  >
                    Cancelar
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="z-btn-ghost ctl-md gap-1.5 text-crimson-text hover:bg-crimson-wash"
                >
                  <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Remover</span>
                </button>
              )}
            </div>
          ) : null}
        </div>
      </form>
    </aside>
  );
};
