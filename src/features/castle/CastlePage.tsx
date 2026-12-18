import React, { useCallback, useMemo, useState } from 'react';
import { restoreCastleNode } from '../../lib/sanitize';
import { toggleCastleRequirement, withRequirementCost } from '../../lib/castle-requirements';
import { useCampaignState, useCampaignActions } from '../../lib/store';
import type { CastleNode, CastleNodeStatus, CastleState } from '../../types';
import { CastleDmDrawer } from './CastleDmDrawer';
import { useDesktopLayout } from '../../lib/useDesktopLayout';
import { CastleSectors } from './CastleSectors';
import { CastleRadialTree } from './CastleRadialTree';
import { CastleStatusBar, type CastleFilterKey, type CastleGoalSummary } from './CastleStatusBar';
import {
  buildTreeDisplayNodes,
  clampSilver,
  createNewCastleNode,
  stepSupplyDie,
  type DisplayCastleNode,
} from './castleUtils';

/** Tira os campos só de tela (`DisplayCastleNode`) antes de gravar o nó. */
function toStoredNode(node: DisplayCastleNode): CastleNode {
  const {
    isHiddenFromViewer: _hidden,
    isVirtualResident: _virtual,
    isResidentNode: _resNode,
    resolvedIcon: _resolvedIcon,
    canvasPos: _canvasPos,
    requirementView: _reqView,
    ...rawNode
  } = node;
  return rawNode;
}

export interface CastleWorkspaceViewProps {
  castle: CastleState;
  isDm: boolean;
  /** Permite controlar o nó selecionado (útil para testes e integrações) */
  initialSelectedNodeId?: string | null;
  onAdjustSilver?: (delta: number) => void;
  onStepSupplyDie?: (delta: -1 | 1) => void;
  onSaveNode?: (updated: CastleNode) => void;
  /** Restaura um nó disponível gastando prata do cofre (Mestre e jogadores com ficha) */
  onRestoreNode?: (node: DisplayCastleNode) => void;
  /** Só o Mestre: marca ou desmarca um requisito de obra */
  onToggleRequirement?: (node: DisplayCastleNode, requirementId: string) => void;
  onSetGoalNode?: (nodeId: string | null) => void;
  onAddNode?: (parentId?: string) => string | void;
  onDeleteNode?: (node: DisplayCastleNode) => void;
}

export const CastleWorkspaceView: React.FC<CastleWorkspaceViewProps> = ({
  castle,
  isDm,
  initialSelectedNodeId = null,
  onAdjustSilver,
  onStepSupplyDie,
  onSaveNode,
  onRestoreNode,
  onToggleRequirement,
  onSetGoalNode,
  onAddNode,
  onDeleteNode,
}) => {
  const CastleView = useDesktopLayout() ? CastleRadialTree : CastleSectors;
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(initialSelectedNodeId);
  const [drawerOpen, setDrawerOpen] = useState<boolean>(Boolean(isDm && initialSelectedNodeId));
  const [filter, setFilter] = useState<CastleFilterKey>('all');
  const [dismissedVirtualIds, setDismissedVirtualIds] = useState<ReadonlySet<string>>(
    () => new Set<string>()
  );

  const displayNodes = useMemo(
    () => buildTreeDisplayNodes(castle, isDm, dismissedVirtualIds),
    [castle, isDm, dismissedVirtualIds]
  );

  const counts = useMemo(() => {
    const tally = { active: 0, building: 0, available: 0, locked: 0, unknown: 0, stalled: 0 };
    for (const node of displayNodes) {
      tally[node.status] += 1;
      if (node.status === 'active' && node.stalled) tally.stalled += 1;
    }
    return tally;
  }, [displayNodes]);

  const filteredNodes = useMemo(() => {
    if (filter === 'all') return displayNodes;
    return displayNodes.filter((n) => {
      if (n.branch === 'nucleo') return true;
      if (filter === 'stalled') return n.status === 'active' && Boolean(n.stalled);
      return n.status === filter;
    });
  }, [displayNodes, filter]);

  const goalSummary = useMemo<CastleGoalSummary | null>(() => {
    if (!castle.goalNodeId) return null;
    const node = displayNodes.find((n) => n.id === castle.goalNodeId);
    if (!node || node.isHiddenFromViewer || node.status === 'active') return null;
    const reqs = node.requirementView;
    const remainingReqs = reqs ? reqs.total - reqs.met : 0;
    return {
      id: node.id,
      title: node.title,
      remainingReqs,
      missingSilver: node.costSilver,
    };
  }, [castle.goalNodeId, displayNodes]);

  const selectedNode = useMemo(
    () => (selectedNodeId ? displayNodes.find((n) => n.id === selectedNodeId) ?? null : null),
    [displayNodes, selectedNodeId]
  );

  const selectedCanBeGoal = useMemo(() => {
    if (!selectedNode || selectedNode.isHiddenFromViewer) return null;
    if (selectedNode.status !== 'available' && selectedNode.status !== 'building') return null;
    return {
      id: selectedNode.id,
      title: selectedNode.title,
      isCurrentGoal: castle.goalNodeId === selectedNode.id,
    };
  }, [selectedNode, castle.goalNodeId]);

  const handleSelectNode = useCallback((node: DisplayCastleNode | null) => {
    setSelectedNodeId(node ? node.id : null);
    if (!node) {
      setDrawerOpen(false);
    }
  }, []);

  const handleOpenDmEditor = useCallback(
    (node: DisplayCastleNode) => {
      if (!isDm) return;
      setSelectedNodeId(node.id);
      setDrawerOpen(true);
    },
    [isDm]
  );

  const handleQuickStatusChange = useCallback(
    (node: DisplayCastleNode, status: CastleNodeStatus) => {
      if (!isDm || !onSaveNode) return;
      onSaveNode({ ...toStoredNode(node), status });
    },
    [isDm, onSaveNode]
  );

  const handleToggleStalled = useCallback(
    (node: DisplayCastleNode) => {
      if (!isDm || !onSaveNode) return;
      const stored = toStoredNode(node);
      if (stored.stalled) delete stored.stalled;
      else stored.stalled = true;
      onSaveNode(stored);
    },
    [isDm, onSaveNode]
  );

  const handleAddRootOrChild = useCallback(
    (parentId?: string) => {
      if (!isDm || !onAddNode) return;
      const createdId = onAddNode(parentId);
      if (typeof createdId === 'string') {
        setSelectedNodeId(createdId);
        setDrawerOpen(true);
      }
    },
    [isDm, onAddNode]
  );

  const handleDeleteNode = useCallback(
    (node: DisplayCastleNode) => {
      if (!isDm) return;
      if (node.isVirtualResident) {
        setDismissedVirtualIds((prev) => {
          const next = new Set(prev);
          next.add(node.id);
          return next;
        });
      }
      onDeleteNode?.(node);
      setSelectedNodeId(null);
      setDrawerOpen(false);
    },
    [isDm, onDeleteNode]
  );

  return (
    <div className="castle-workspace overflow-clip flex h-[calc(100dvh-var(--app-top-h)-var(--mobile-nav-h))] flex-col bg-void">
      <CastleStatusBar
        castleName={castle.name || 'Castelo de Valgris'}
        silver={castle.silver}
        supplyDie={castle.supplyDie}
        activeCount={counts.active}
        buildingCount={counts.building}
        availableCount={counts.available}
        lockedCount={counts.locked}
        unknownCount={counts.unknown}
        stalledCount={counts.stalled}
        isDm={isDm}
        filter={filter}
        onChangeFilter={setFilter}
        goal={goalSummary}
        selectedCanBeGoal={selectedCanBeGoal}
        onSelectGoal={isDm ? onSetGoalNode : undefined}
        onFocusNode={(nodeId) => {
          setFilter('all');
          setSelectedNodeId(nodeId);
        }}
        onAdjustSilver={onAdjustSilver}
        onStepSupplyDie={isDm ? onStepSupplyDie : undefined}
        onAddNode={isDm ? () => handleAddRootOrChild() : undefined}
      />

      <div className="relative flex min-h-0 flex-1 flex-col lg:flex-row">
        <CastleView
          nodes={filteredNodes}
          isDm={isDm}
          partySilver={castle.silver}
          selectedNodeId={selectedNodeId}
          onSelectNode={handleSelectNode}
          onQuickStatusChange={isDm ? handleQuickStatusChange : undefined}
          onRestoreNode={onRestoreNode}
          onToggleRequirement={isDm ? onToggleRequirement : undefined}
          onToggleStalled={isDm && onSaveNode ? handleToggleStalled : undefined}
          onOpenDmEditor={isDm ? handleOpenDmEditor : undefined}
        />

        {isDm && drawerOpen && selectedNode && (
          <CastleDmDrawer
            node={selectedNode}
            allNodes={displayNodes}
            onClose={() => setDrawerOpen(false)}
            onSaveNode={(updated) => onSaveNode?.(updated)}
            onAddChildNode={(parent) => handleAddRootOrChild(parent.id)}
            onDeleteNode={handleDeleteNode}
            onToggleRequirement={onToggleRequirement}
          />
        )}
      </div>
    </div>
  );
};

export const CastlePage: React.FC = () => {
  const { state, session, effectiveRole } = useCampaignState();
  const { updateCampaign, updatePlayerSheet } = useCampaignActions();
  const isDm = effectiveRole === 'dm';
  // Jogador com ficha vinculada usa a prata do castelo como cofre do grupo
  const playerSheetId = !isDm ? session.playerSheetId ?? null : null;

  const handleRestoreNode = useCallback(
    (node: DisplayCastleNode) => {
      if (!isDm) {
        if (!playerSheetId) return;
        void updatePlayerSheet(playerSheetId, { restoreNodeId: node.id });
        return;
      }
      void updateCampaign((prev) => restoreCastleNode(prev, node.id, { allowBuilding: true }));
    },
    [isDm, playerSheetId, updatePlayerSheet, updateCampaign]
  );

  const handleToggleRequirement = useCallback(
    (node: DisplayCastleNode, requirementId: string) => {
      if (!isDm) return;
      void updateCampaign((prev) => toggleCastleRequirement(prev, node.id, requirementId));
    },
    [isDm, updateCampaign]
  );

  const handleAdjustSilver = useCallback(
    (delta: number) => {
      if (!isDm) {
        if (!playerSheetId) return;
        void updatePlayerSheet(playerSheetId, {
          partySilver: clampSilver(state.castle.silver + delta),
        });
        return;
      }
      void updateCampaign((prev) => {
        const nextSilver = clampSilver(prev.castle.silver + delta);
        return {
          ...prev,
          resources: {
            ...prev.resources,
            silver: nextSilver,
          },
          castle: {
            ...prev.castle,
            silver: nextSilver,
          },
        };
      });
    },
    [isDm, playerSheetId, state.castle.silver, updateCampaign, updatePlayerSheet]
  );

  const handleSetGoalNode = useCallback(
    (nodeId: string | null) => {
      if (!isDm) return;
      void updateCampaign((prev) => ({
        ...prev,
        castle: {
          ...prev.castle,
          goalNodeId: nodeId,
        },
      }));
    },
    [isDm, updateCampaign]
  );

  const handleStepSupplyDie = useCallback(
    (delta: -1 | 1) => {
      if (!isDm) return;
      void updateCampaign((prev) => ({
        ...prev,
        castle: {
          ...prev.castle,
          supplyDie: stepSupplyDie(prev.castle.supplyDie, delta),
        },
      }));
    },
    [isDm, updateCampaign]
  );

  const handleSaveNode = useCallback(
    (updated: CastleNode) => {
      if (!isDm) return;
      void updateCampaign((prev) => {
        const exists = prev.castle.nodes.some((n) => n.id === updated.id);
        const saved = withRequirementCost(updated);
        const nextNodes = exists
          ? prev.castle.nodes.map((n) => (n.id === updated.id ? saved : n))
          : [...prev.castle.nodes, saved];
        return {
          ...prev,
          castle: {
            ...prev.castle,
            nodes: nextNodes,
          },
        };
      });
    },
    [isDm, updateCampaign]
  );

  const handleAddNode = useCallback(
    (parentId?: string): string | void => {
      if (!isDm) return;
      const created = createNewCastleNode(state.castle.nodes, parentId);
      void updateCampaign((prev) => ({
        ...prev,
        castle: {
          ...prev.castle,
          nodes: [...prev.castle.nodes, created],
        },
      }));
      return created.id;
    },
    [isDm, state.castle.nodes, updateCampaign]
  );

  const handleDeleteNode = useCallback(
    (target: DisplayCastleNode) => {
      if (!isDm) return;
      void updateCampaign((prev) => ({
        ...prev,
        castle: {
          ...prev.castle,
          nodes: prev.castle.nodes
            .filter((n) => n.id !== target.id)
            .map((n) => ({
              ...n,
              parentIds: n.parentIds.filter((pid) => pid !== target.id),
            })),
        },
      }));
    },
    [isDm, updateCampaign]
  );

  return (
    <CastleWorkspaceView
      castle={state.castle}
      isDm={isDm}
      onAdjustSilver={isDm || playerSheetId ? handleAdjustSilver : undefined}
      onStepSupplyDie={handleStepSupplyDie}
      onSaveNode={handleSaveNode}
      onRestoreNode={isDm || playerSheetId ? handleRestoreNode : undefined}
      onToggleRequirement={isDm ? handleToggleRequirement : undefined}
      onSetGoalNode={isDm ? handleSetGoalNode : undefined}
      onAddNode={handleAddNode}
      onDeleteNode={handleDeleteNode}
    />
  );
};
