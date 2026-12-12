import React, { useCallback, useMemo, useState } from 'react';
import { restoreCastleNode } from '../../lib/sanitize';
import { useCampaignState, useCampaignActions } from '../../lib/store';
import type { CastleNode, CastleNodeStatus, CastleState } from '../../types';
import { CastleDmDrawer } from './CastleDmDrawer';
import { CastleRadialTree } from './CastleRadialTree';
import { CastleStatusBar } from './CastleStatusBar';
import {
  buildTreeDisplayNodes,
  clampAttention,
  clampSilver,
  createNewCastleNode,
  stepSupplyDie,
  type DisplayCastleNode,
} from './castleUtils';

export interface CastleWorkspaceViewProps {
  castle: CastleState;
  isDm: boolean;
  /** Permite controlar o nó selecionado (útil para testes e integrações) */
  initialSelectedNodeId?: string | null;
  onAdjustSilver?: (delta: number) => void;
  onAdjustAttention?: (delta: number) => void;
  onStepSupplyDie?: (delta: -1 | 1) => void;
  onSaveNode?: (updated: CastleNode) => void;
  /** Restaura um nó disponível gastando prata do cofre (Mestre e jogadores com ficha) */
  onRestoreNode?: (node: DisplayCastleNode) => void;
  onAddNode?: (parentId?: string) => string | void;
  onDeleteNode?: (node: DisplayCastleNode) => void;
}

export const CastleWorkspaceView: React.FC<CastleWorkspaceViewProps> = ({
  castle,
  isDm,
  initialSelectedNodeId = null,
  onAdjustSilver,
  onAdjustAttention,
  onStepSupplyDie,
  onSaveNode,
  onRestoreNode,
  onAddNode,
  onDeleteNode,
}) => {
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(initialSelectedNodeId);
  const [drawerOpen, setDrawerOpen] = useState<boolean>(Boolean(isDm && initialSelectedNodeId));
  const [dismissedVirtualIds, setDismissedVirtualIds] = useState<ReadonlySet<string>>(
    () => new Set<string>()
  );

  const displayNodes = useMemo(
    () => buildTreeDisplayNodes(castle, isDm, dismissedVirtualIds),
    [castle, isDm, dismissedVirtualIds]
  );

  const counts = useMemo(() => {
    let active = 0;
    let available = 0;
    let locked = 0;
    for (const node of displayNodes) {
      if (node.status === 'active') active += 1;
      else if (node.status === 'available') available += 1;
      else locked += 1;
    }
    return { active, available, locked };
  }, [displayNodes]);

  const selectedNode = useMemo(
    () => (selectedNodeId ? displayNodes.find((n) => n.id === selectedNodeId) ?? null : null),
    [displayNodes, selectedNodeId]
  );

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
      const {
        isHiddenFromViewer: _hidden,
        isVirtualResident: _virtual,
        isResidentNode: _resNode,
        resolvedIcon: _resolvedIcon,
        canvasPos: _canvasPos,
        ...rawNode
      } = node;
      onSaveNode({ ...rawNode, status });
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
    <div className="castle-workspace flex min-h-[calc(100dvh-var(--app-top-h)-var(--mobile-nav-h))] flex-col bg-void">
      <CastleStatusBar
        castleName={castle.name || 'Castelo de Valgris'}
        silver={castle.silver}
        attention={castle.attention}
        supplyDie={castle.supplyDie}
        activeCount={counts.active}
        availableCount={counts.available}
        lockedCount={counts.locked}
        isDm={isDm}
        onAdjustSilver={onAdjustSilver}
        onAdjustAttention={isDm ? onAdjustAttention : undefined}
        onStepSupplyDie={isDm ? onStepSupplyDie : undefined}
        onAddNode={isDm ? () => handleAddRootOrChild() : undefined}
      />

      <div className="relative flex flex-1 flex-col lg:flex-row">
        <CastleRadialTree
          nodes={displayNodes}
          isDm={isDm}
          partySilver={castle.silver}
          selectedNodeId={selectedNodeId}
          onSelectNode={handleSelectNode}
          onQuickStatusChange={isDm ? handleQuickStatusChange : undefined}
          onRestoreNode={onRestoreNode}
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
      void updateCampaign((prev) => restoreCastleNode(prev, node.id));
    },
    [isDm, playerSheetId, updatePlayerSheet, updateCampaign]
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

  const handleAdjustAttention = useCallback(
    (delta: number) => {
      if (!isDm) return;
      void updateCampaign((prev) => ({
        ...prev,
        castle: {
          ...prev.castle,
          attention: clampAttention(prev.castle.attention + delta),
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
        const nextNodes = exists
          ? prev.castle.nodes.map((n) => (n.id === updated.id ? updated : n))
          : [...prev.castle.nodes, updated];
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
      onAdjustAttention={handleAdjustAttention}
      onStepSupplyDie={handleStepSupplyDie}
      onSaveNode={handleSaveNode}
      onRestoreNode={isDm || playerSheetId ? handleRestoreNode : undefined}
      onAddNode={handleAddNode}
      onDeleteNode={handleDeleteNode}
    />
  );
};
