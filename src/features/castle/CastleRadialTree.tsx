import { clamp } from '../../lib/math';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { EyeOff, HelpCircle, List, Lock, Maximize2, ZoomIn, ZoomOut } from 'lucide-react';
import type { CastleNodeBranch, CastleNodeStatus } from '../../types';
import { CastleNodeTooltip } from './CastleNodeTooltip';
import {
  LOCKED_TOOLTIP_TEXT,
  STATUS_LABELS,
  UNKNOWN_TOOLTIP_TEXT,
  isHiddenStatus,
  computeDynamicViewBox,
  computeFiligreePaths,
  type DisplayCastleNode,
} from './castleUtils';

const MIN_ZOOM = 0.65;
const MAX_ZOOM = 3.5;
const MOBILE_START_ZOOM = 2.8;

export interface CastleRadialTreeProps {
  nodes: DisplayCastleNode[];
  isDm: boolean;
  /** Prata do cofre, mostrada no painel dos nós disponíveis (visão de jogador) */
  partySilver?: number;
  selectedNodeId: string | null;
  onSelectNode: (node: DisplayCastleNode | null) => void;
  onQuickStatusChange?: (node: DisplayCastleNode, status: CastleNodeStatus) => void;
  onRestoreNode?: (node: DisplayCastleNode) => void;
  onToggleRequirement?: (node: DisplayCastleNode, requirementId: string) => void;
  onToggleStalled?: (node: DisplayCastleNode) => void;
  onOpenDmEditor?: (node: DisplayCastleNode) => void;
}

const BRANCH_WATERMARKS: Partial<Record<CastleNodeBranch, string>> = {
  arcano: 'bruxaria e religião',
  sustento: 'sustento',
  guerra: 'guerra',
  abrigo: 'abrigo',
  contatos: 'contatos',
};

interface BranchWatermark {
  branch: CastleNodeBranch;
  text: string;
  x: number;
  y: number;
}

/**
 * Posiciona o nome de cada setor fora do grupo de nós dele: acima, se o setor fica na metade de
 * cima da árvore; abaixo, se fica na de baixo. Antes as posições eram fixas e os nós cobriam os nomes.
 */
export function computeBranchWatermarks(nodes: DisplayCastleNode[]): BranchWatermark[] {
  const groups = new Map<CastleNodeBranch, DisplayCastleNode[]>();
  for (const node of nodes) {
    if (node.branch === 'nucleo' || node.parentIds.length === 0) continue;
    const list = groups.get(node.branch) ?? [];
    list.push(node);
    groups.set(node.branch, list);
  }

  const marks: BranchWatermark[] = [];
  for (const [branch, list] of groups) {
    const text = BRANCH_WATERMARKS[branch];
    if (!text) continue;
    const xs = list.map((n) => n.canvasPos.x);
    const ys = list.map((n) => n.canvasPos.y);
    const meanY = ys.reduce((sum, y) => sum + y, 0) / ys.length;
    // Guerra fica acima da Muralha, longe dos contatos do canto inferior.
    const above = branch === 'guerra' || meanY < 0;
    marks.push({
      branch,
      text,
      x: Math.round((Math.min(...xs) + Math.max(...xs)) / 2),
      // Meia altura do bloco (31) + folga; a linha de base do texto fica longe dos blocos
      y: above ? Math.min(...ys) - 54 : Math.max(...ys) + 86,
    });
  }
  return marks;
}

/** Quebra rótulos longos em até 2 linhas equilibradas para blocos Zine */
function splitLabelLines(title: string, maxChars = 18): string[] {
  const clean = title.trim();
  if (clean.length <= maxChars) return [clean];

  const words = clean.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length <= maxChars || !current) {
      current = next;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);

  if (lines.length <= 2) return lines;
  return [lines[0], `${lines.slice(1).join(' ').slice(0, maxChars - 1)}…`];
}

export const CastleRadialTree: React.FC<CastleRadialTreeProps> = ({
  nodes,
  isDm,
  partySilver,
  selectedNodeId,
  onSelectNode,
  onQuickStatusChange,
  onRestoreNode,
  onToggleRequirement,
  onToggleStalled,
  onOpenDmEditor,
}) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  // Dá tempo de atravessar o mapa até a prévia, inclusive passando por outra ala.
  const hoverTimer = useRef<number | undefined>(undefined);
  const cancelHoverChange = () => window.clearTimeout(hoverTimer.current);
  useEffect(() => () => window.clearTimeout(hoverTimer.current), []);
  const [previewRight, setPreviewRight] = useState(false);
  const changePreview = (id: string | null, target?: SVGGElement) => {
    cancelHoverChange();
    if (selectedNodeId) return;
    const update = () => {
      // Não cobrir a ala antes que o usuário possa clicar nela.
      const stage = svgRef.current?.getBoundingClientRect();
      if (target && stage) {
        const rect = target.getBoundingClientRect();
        setPreviewRight(rect.left < stage.left + 376 && rect.left + rect.width / 2 < stage.left + stage.width / 2);
      }
      setHoveredId(id);
    };
    if (id && !hoveredId) update();
    else hoverTimer.current = window.setTimeout(update, id ? 160 : 650);
  };
  const tooltipWrapRef = useRef<HTMLDivElement>(null);
  const [focusedId, setFocusedId] = useState<string | null>(null);
  // No celular a árvore inteira vira um grão: abre aproximada no coração do castelo (arraste e pinça para navegar)
  const [zoom, setZoom] = useState<number>(() =>
    typeof window !== 'undefined' && window.matchMedia('(max-width: 639px)').matches ? MOBILE_START_ZOOM : 1
  );
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState<boolean>(false);
  // Proporção real do palco (largura/altura). No celular o palco é alto e estreito: usar a proporção
  // 16:9 fixa deixava uma faixa fina de árvore no meio de um vazio enorme.
  const [stageAspect, setStageAspect] = useState<number | null>(null);
  const [showListOverlay, setShowListOverlay] = useState<boolean>(false);

  // Skip-delay: anima apenas na primeira abertura da lâmina (null -> nó)
  const hadActiveNodeRef = useRef<boolean>(false);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const panLayerRef = useRef<SVGGElement | null>(null);

  // Pinça com dois dedos: ponteiros ativos e distância/zoom no início do gesto
  const pointersRef = useRef(new Map<number, { x: number; y: number }>());
  const pinchRef = useRef<{ dist: number; zoom: number } | null>(null);

  const dragOriginRef = useRef<{
    clientX: number;
    clientY: number;
    dxSvg: number;
    dySvg: number;
    moved: boolean;
  } | null>(null);

  const baseViewBox = useMemo(() => computeDynamicViewBox(nodes), [nodes]);

  useEffect(() => {
    const el = svgRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const measure = () => {
      const { width, height } = el.getBoundingClientRect();
      // Só adapta em palco mais alto que largo; no desktop vale o 16:9 do desenho
      setStageAspect(width > 0 && height > 0 && width < height ? width / height : null);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const edges = useMemo(() => computeFiligreePaths(nodes), [nodes]);
  const branchMarks = useMemo(() => computeBranchWatermarks(nodes), [nodes]);

  const activeNode = useMemo(() => {
    const id = selectedNodeId ?? hoveredId ?? focusedId;
    if (!id) return null;
    return nodes.find((n) => n.id === id) ?? null;
  }, [nodes, selectedNodeId, hoveredId, focusedId]);

  const animateTooltipEntrance = activeNode !== null && !hadActiveNodeRef.current;

  useEffect(() => {
    hadActiveNodeRef.current = activeNode !== null;
  }, [activeNode]);

  const isPinned = selectedNodeId !== null;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        cancelHoverChange();
        setHoveredId(null);
        setFocusedId(null);
        setShowListOverlay(false);
        onSelectNode(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onSelectNode]);

  const handleResetView = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    if (panLayerRef.current) {
      panLayerRef.current.removeAttribute('transform');
    }
  }, []);

  const handleZoomBy = useCallback((factor: number) => {
    setZoom((prev) => Number(clamp(prev * factor, MIN_ZOOM, MAX_ZOOM).toFixed(2)));
  }, []);

  const handleWheel = useCallback((event: WheelEvent) => {
    if (Math.abs(event.deltaY) < 1) return;
    if (event.ctrlKey || event.metaKey) {
      event.preventDefault();
      const factor = event.deltaY < 0 ? 1.12 : 0.89;
      setZoom((prev) => Number(clamp(prev * factor, MIN_ZOOM, MAX_ZOOM).toFixed(2)));
      return;
    }
    // A roda também rola os detalhes com o ponteiro sobre a ala.
    const target = event.target as Element | null;
    if (!target?.closest('[data-castle-node="true"]')) return;
    const panel = tooltipWrapRef.current?.querySelector<HTMLElement>('aside');
    if (!panel) return;
    event.preventDefault();
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? panel.clientHeight : 1;
    panel.scrollTop += event.deltaY * unit;
  }, []);

  // O listener delegado do React é passivo e não cancela a rolagem da página.
  useEffect(() => {
    const svg = svgRef.current;
    svg?.addEventListener('wheel', handleWheel, { passive: false });
    return () => svg?.removeEventListener('wheel', handleWheel);
  }, [handleWheel]);

  const handlePointerDown = useCallback((event: React.PointerEvent<SVGSVGElement>) => {
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointersRef.current.size === 2) {
      // Segundo dedo: cancela o arraste e começa a pinça
      const [a, b] = [...pointersRef.current.values()];
      pinchRef.current = { dist: Math.hypot(a.x - b.x, a.y - b.y) || 1, zoom };
      dragOriginRef.current = null;
      panLayerRef.current?.removeAttribute('transform');
      setIsDragging(false);
      return;
    }
    if (event.button !== 0) return;
    const target = event.target as Element | null;
    if (target?.closest('[data-castle-node="true"]')) return;

    dragOriginRef.current = {
      clientX: event.clientX,
      clientY: event.clientY,
      dxSvg: 0,
      dySvg: 0,
      moved: false,
    };
    setIsDragging(true);
  }, [zoom]);

  // Pan sem re-renderizar React a cada pixel: atualiza direto o `transform` no `<g ref>`
  const handlePointerMove = useCallback(
    (event: React.PointerEvent<SVGSVGElement>) => {
      if (pointersRef.current.has(event.pointerId)) {
        pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
      }
      const pinch = pinchRef.current;
      if (pinch && pointersRef.current.size === 2) {
        const [a, b] = [...pointersRef.current.values()];
        const ratio = Math.hypot(a.x - b.x, a.y - b.y) / pinch.dist;
        setZoom(Number(clamp(pinch.zoom * ratio, MIN_ZOOM, MAX_ZOOM).toFixed(2)));
        return;
      }
      const origin = dragOriginRef.current;
      if (!origin || !svgRef.current || !panLayerRef.current) return;

      const rect = svgRef.current.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const dxScreen = event.clientX - origin.clientX;
      const dyScreen = event.clientY - origin.clientY;
      if (Math.hypot(dxScreen, dyScreen) > 4) {
        origin.moved = true;
      }

      const viewW = baseViewBox.width / zoom;
      const viewH = stageAspect ? viewW / stageAspect : baseViewBox.height / zoom;
      const dxSvg = (dxScreen / rect.width) * viewW;
      const dySvg = (dyScreen / rect.height) * viewH;

      origin.dxSvg = dxSvg;
      origin.dySvg = dySvg;
      panLayerRef.current.setAttribute('transform', `translate(${dxSvg.toFixed(1)}, ${dySvg.toFixed(1)})`);
    },
    [baseViewBox.height, baseViewBox.width, zoom, stageAspect]
  );

  const handlePointerUp = useCallback(() => {
    const origin = dragOriginRef.current;
    dragOriginRef.current = null;
    setIsDragging(false);

    if (panLayerRef.current) {
      panLayerRef.current.removeAttribute('transform');
    }

    if (!origin) return;

    if (origin.moved) {
      setPan((prev) => ({
        x: prev.x - origin.dxSvg,
        y: prev.y - origin.dySvg,
      }));
    } else {
      onSelectNode(null);
    }
  }, [onSelectNode]);

  const handlePointerEnd = useCallback(
    (event: React.PointerEvent<SVGSVGElement>) => {
      pointersRef.current.delete(event.pointerId);
      if (pinchRef.current) {
        // Fim da pinça: não seleciona nem arrasta com o dedo que sobrou
        if (pointersRef.current.size === 0) pinchRef.current = null;
        return;
      }
      handlePointerUp();
    },
    [handlePointerUp]
  );

  const currentViewBox = useMemo(() => {
    const w = baseViewBox.width / zoom;
    const h = stageAspect ? w / stageAspect : baseViewBox.height / zoom;
    const cx = baseViewBox.x + baseViewBox.width / 2 + pan.x;
    const cy = baseViewBox.y + baseViewBox.height / 2 + pan.y;
    return `${(cx - w / 2).toFixed(1)} ${(cy - h / 2).toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`;
  }, [baseViewBox, pan.x, pan.y, zoom, stageAspect]);

  const handleNodeActivate = useCallback(
    (node: DisplayCastleNode) => {
      if (selectedNodeId === node.id) {
        // Segundo toque no mesmo nó não mexe no painel: o jogador fecha pelo X, pelo Esc ou tocando fora
        if (isDm && onOpenDmEditor) {
          onOpenDmEditor(node);
        }
        return;
      }
      cancelHoverChange();
      setHoveredId(null);
      onSelectNode(node);
      if (isDm && onOpenDmEditor) {
        onOpenDmEditor(node);
      }
    },
    [isDm, onOpenDmEditor, onSelectNode, selectedNodeId]
  );

  return (
    <div
      className="castle-stage relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden select-none bg-z-black"
    >
      {/* Estilos locais de interação Zine (sem pulse infinito nem transition: all) */}
      <style>{`
        .castle-node-scale {
          transition: transform 160ms cubic-bezier(0.2, 0.8, 0.2, 1);
          transform-box: fill-box;
          transform-origin: center;
        }
        @media (hover: hover) and (pointer: fine) {
          .castle-node-group:hover .castle-node-scale {
            transform: scale(1.05);
          }
        }
        .castle-node-group:focus-visible .castle-node-scale {
          transform: scale(1.05);
        }
        .castle-node-group:active .castle-node-scale {
          transform: scale(0.97);
        }
        .castle-node-group:focus-visible {
          outline: none;
        }
        @media (prefers-reduced-motion: reduce) {
          .castle-node-scale {
            transition: none;
          }
          .castle-node-group:hover .castle-node-scale,
          .castle-node-group:focus-visible .castle-node-scale,
          .castle-node-group:active .castle-node-scale {
            transform: none;
          }
        }
      `}</style>

      {/* Palco SVG Widescreen Zine */}
      <svg
        ref={svgRef}
        viewBox={currentViewBox}
        preserveAspectRatio="xMidYMid meet"
        role="group"
        aria-label="Árvore radial de melhorias do Castelo de Valgris"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onPointerLeave={handlePointerEnd}
        className={`relative z-10 min-h-0 w-full flex-1 ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
        style={{ touchAction: 'none' }}
      >
        {/* Camada móvel controlada por ref durante arraste */}
        <g ref={panLayerRef}>
          {/* Nomes dos setores em gótica ao fundo, fora dos blocos de cada setor */}
          <g
            aria-hidden="true"
            data-testid="castle-branch-labels"
            className="pointer-events-none select-none font-gothic"
            fill="var(--z-ink-3)"
            opacity={0.8}
          >
            {branchMarks.map((mark) => (
              <text
                key={mark.branch}
                data-branch={mark.branch}
                x={mark.x}
                y={mark.y}
                fontSize={mark.branch === 'arcano' ? 38 : 44}
                textAnchor="middle"
              >
                {mark.text}
              </text>
            ))}
          </g>

          {/* Ligações entre nós: ativa branca sólida 3px, disponível tracejada, trancada pontilhada */}
          <g aria-hidden="true">
            {edges.map((edge) => {
              const isActiveEdge = edge.status === 'active';
              const isAvailableEdge = edge.status === 'available';
              const strokeColor = isActiveEdge
                ? 'var(--z-paper)'
                : isAvailableEdge
                  ? 'var(--z-ink-2)'
                  : 'var(--z-empty)';
              const strokeWidth = isActiveEdge ? 3 : 2;
              const strokeDasharray = isActiveEdge
                ? undefined
                : isAvailableEdge
                  ? '9 7'
                  : '3 7';

              return (
                <path
                  key={edge.id}
                  d={edge.mainPath}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth={strokeWidth}
                  strokeDasharray={strokeDasharray}
                />
              );
            })}
          </g>

          {/* Nós em blocos de papel colado */}
          <g>
            {nodes.map((node, nodeIdx) => {
              const isRoot = node.parentIds.length === 0 || node.branch === 'nucleo';
              const isHiddenLocked = !isDm && (isHiddenStatus(node.status) || node.isHiddenFromViewer);
              const isUnknown = node.status === 'unknown';
              const isActive = node.status === 'active';
              const isAvailable = node.status === 'available';
              const isBuilding = node.status === 'building';
              const isSelected = selectedNodeId === node.id;
              const isFocused = focusedId === node.id;
              const isMorador = node.isResidentNode;
              const accent = isMorador ? 'var(--z-app-2)' : 'var(--z-app)';

              const boxW = isRoot ? 216 : 164;
              const boxH = isRoot ? 76 : 62;
              const rot = isRoot ? -3 : ((nodeIdx % 3) - 1) * 1.6;

              const bgFill = isHiddenLocked
                ? 'var(--z-black)'
                : isActive
                  ? accent
                  : 'var(--z-black)';
              const borderStroke = isHiddenLocked
                ? 'var(--z-empty)'
                : isActive
                  ? accent
                  : isBuilding
                    ? accent
                    : isAvailable
                      ? (isMorador ? 'var(--z-app-2)' : 'var(--z-paper)')
                      : 'var(--z-empty)';
              const borderDash = isHiddenLocked || isHiddenStatus(node.status) ? '6 4' : undefined;
              const borderWidth = isActive || isBuilding ? 3 : 2;

              const titleFill = isHiddenLocked
                ? 'var(--z-muted-skill)'
                : isActive
                  ? 'var(--z-black)'
                  : isAvailable || isBuilding
                    ? 'var(--z-paper)'
                    : 'var(--z-muted-skill)';
              const subFill = isHiddenLocked
                ? 'var(--z-muted-skill)'
                : isActive
                  ? 'var(--z-black)'
                  : isAvailable || isBuilding
                    ? accent
                    : 'var(--z-muted-skill)';

              // NUNCA vaza título de nó bloqueado para jogadores
              const labelLines = isHiddenLocked
                ? []
                : isRoot
                  ? [node.title.toLowerCase()]
                  : splitLabelLines(node.title, 18);

              const reqView = node.requirementView;
              const shortHint = isHiddenLocked
                ? ''
                : isRoot
                  ? 'sede do grupo'
                  : node.status === 'locked'
                    ? 'trancada'
                    : isUnknown
                      ? 'desconhecida'
                      : isActive && node.stalled
                        ? 'parada'
                        : isBuilding
                          ? reqView
                            ? `em obra · ${reqView.met}/${reqView.total}`
                            : 'em obra'
                          : isAvailable && reqView
                            ? node.costSilver
                              ? `${reqView.met}/${reqView.total} · ${node.costSilver} ${node.costSilver === 1 ? 'prata' : 'pratas'}`
                              : `requisitos ${reqView.met}/${reqView.total}`
                            : isAvailable && node.costSilver
                              ? `${node.costSilver} ${node.costSilver === 1 ? 'prata' : 'pratas'}`
                              : (node.subtitle ?? '').toLowerCase();

              const hintText = shortHint && shortHint.length > 24 ? `${shortHint.slice(0, 23)}…` : shortHint;
              const ariaLabel = isHiddenLocked
                ? isUnknown
                  ? UNKNOWN_TOOLTIP_TEXT
                  : LOCKED_TOOLTIP_TEXT
                : undefined;

              const shadowColor = isSelected
                ? (isActive ? 'var(--z-paper)' : accent)
                : isRoot
                  ? 'var(--z-app-2)'
                  : null;

              return (
                <g
                  key={node.id}
                  data-castle-node="true"
                  data-node-id={node.id}
                  data-node-status={node.status}
                  role="button"
                  tabIndex={0}
                  aria-label={ariaLabel}
                  aria-pressed={isSelected}
                  transform={`translate(${node.canvasPos.x}, ${node.canvasPos.y})`}
                  className="castle-node-group cursor-pointer"
                  onMouseEnter={(event) => changePreview(node.id, event.currentTarget)}
                  onMouseLeave={() => changePreview(null)}
                  onFocus={() => setFocusedId(node.id)}
                  onBlur={() => setFocusedId((prev) => (prev === node.id ? null : prev))}
                  onClick={(event) => {
                    event.stopPropagation();
                    handleNodeActivate(node);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      handleNodeActivate(node);
                    }
                  }}
                >
                  {isHiddenLocked ? null : <desc>{STATUS_LABELS[node.status]}</desc>}

                  <g className="castle-node-scale" transform={`rotate(${rot})`}>
                    {/* Sombra dura deslocada (núcleo ou nó selecionado) */}
                    {shadowColor ? (
                      <rect
                        x={-boxW / 2 + 6}
                        y={-boxH / 2 + 6}
                        width={boxW}
                        height={boxH}
                        fill={shadowColor}
                      />
                    ) : null}

                    {/* Contorno de foco de teclado */}
                    {isFocused ? (
                      <rect
                        x={-boxW / 2 - 4}
                        y={-boxH / 2 - 4}
                        width={boxW + 8}
                        height={boxH + 8}
                        fill="none"
                        stroke="var(--z-app-2)"
                        strokeWidth={3}
                      />
                    ) : null}

                    {/* Bloco principal */}
                    <rect
                      x={-boxW / 2}
                      y={-boxH / 2}
                      width={boxW}
                      height={boxH}
                      fill={bgFill}
                      stroke={borderStroke}
                      strokeWidth={borderWidth}
                      strokeDasharray={borderDash}
                    />

                    {/* Conteúdo interno: bloqueado (jogador) vs visível */}
                    {isHiddenLocked && isUnknown ? (
                      <text
                        aria-hidden="true"
                        x="0"
                        y="11"
                        textAnchor="middle"
                        className="font-anton"
                        style={{ fontSize: '30px', fill: 'var(--z-muted-skill)' }}
                      >
                        ?
                      </text>
                    ) : isHiddenLocked ? (
                      <g aria-hidden="true">
                        <path
                          d="M -6 -2 V -6 A 6 6 0 0 1 6 -6 V -2 M -8 -2 H 8 V 9 H -8 Z"
                          fill="none"
                          stroke="var(--z-muted-skill)"
                          strokeWidth="2"
                          strokeLinecap="square"
                        />
                      </g>
                    ) : (
                      <g>
                        {labelLines.map((line, idx) => {
                          const totalLines = labelLines.length;
                          const baseY =
                            totalLines === 1
                              ? (hintText ? -4 : 5)
                              : (idx === 0 ? -10 : 7);
                          return (
                            <text
                              key={idx}
                              x="0"
                              y={baseY}
                              textAnchor="middle"
                              className={isRoot ? 'font-gothic' : 'font-anton'}
                              style={{
                                fontSize: isRoot ? '25px' : '15px',
                                fill: titleFill,
                                letterSpacing: isRoot ? '0' : '0.02em',
                              }}
                            >
                              {line}
                            </text>
                          );
                        })}
                        {hintText ? (
                          <text
                            x="0"
                            y={labelLines.length > 1 ? 23 : 16}
                            textAnchor="middle"
                            className="font-typewriter"
                            style={{
                              fontSize: '12px',
                              fill: subFill,
                            }}
                          >
                            {hintText}
                          </text>
                        ) : null}
                      </g>
                    )}

                    {/* Selo discreto rosa no canto superior direito para o DM quando bloqueada */}
                    {isDm && node.status === 'locked' ? (
                      <g transform={`translate(${boxW / 2 - 4}, ${-boxH / 2 + 4})`}>
                        <rect x="-10" y="-10" width="20" height="20" fill="var(--z-black)" stroke="var(--z-app-2)" strokeWidth="2" />
                        <path
                          d="M -3.2 -1 V -3.4 A 3.2 3.2 0 0 1 3.2 -3.4 V -1 M -4.2 -1 H 4.2 V 4.8 H -4.2 Z"
                          fill="none"
                          stroke="var(--z-app-2)"
                          strokeWidth="1.5"
                        />
                      </g>
                    ) : null}

                    {/* Selo rosa "?" para o DM quando desconhecida */}
                    {isDm && isUnknown ? (
                      <g transform={`translate(${boxW / 2 - 4}, ${-boxH / 2 + 4})`}>
                        <rect x="-10" y="-10" width="20" height="20" fill="var(--z-black)" stroke="var(--z-app-2)" strokeWidth="2" />
                        <text
                          x="0"
                          y="5.5"
                          textAnchor="middle"
                          className="font-anton"
                          style={{ fontSize: '15px', fill: 'var(--z-app-2)' }}
                        >
                          ?
                        </text>
                      </g>
                    ) : null}
                  </g>
                </g>
              );
            })}
          </g>
        </g>
      </svg>

      {/* Lâmina de detalhes do nó */}
      {activeNode ? (
        <div
          ref={tooltipWrapRef}
          onMouseEnter={cancelHoverChange}
          onMouseLeave={() => changePreview(null)}
          className={`pointer-events-none fixed bottom-[calc(1rem+var(--mobile-nav-h))] left-4 z-30 max-h-[calc(100dvh-7rem-var(--mobile-nav-h))] max-w-[calc(100vw-2rem)] flex-col sm:absolute sm:bottom-5 ${previewRight && hoveredId && !isPinned ? 'sm:left-auto sm:right-5' : 'sm:left-5'} sm:max-h-[calc(100%-2.5rem)] ${
            isDm && isPinned ? 'hidden lg:flex' : 'flex'
          }`}
        >
          <CastleNodeTooltip
            key={activeNode.id}
            node={activeNode}
            isDm={isDm}
            pinned={isPinned}
            partySilver={partySilver}
            animateEntrance={animateTooltipEntrance}
            onClose={() => onSelectNode(null)}
            onQuickStatusChange={onQuickStatusChange}
            onRestoreNode={onRestoreNode}
            onToggleRequirement={onToggleRequirement}
            onToggleStalled={onToggleStalled}
            onEditNode={onOpenDmEditor}
          />
        </div>
      ) : null}

      {/* Controles de zoom e lista no canto inferior direito */}
      <div className="pointer-events-auto absolute bottom-4 right-4 z-20 flex items-center divide-x-[2px] divide-z-rule border-[2px] border-z-rule bg-z-black">
        <button
          type="button"
          data-pressable=""
          onClick={() => setShowListOverlay((prev) => !prev)}
          aria-pressed={showListOverlay}
          title="Alternar lista acessível de instalações"
          className={`inline-flex h-9 items-center gap-1.5 px-3 font-anton text-[14px] ${
            showListOverlay
              ? 'bg-z-app text-z-black'
              : 'text-z-ink2 hover:text-z-paper'
          }`}
        >
          <List className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">Lista</span>
        </button>

        <div className="flex items-center">
          <button
            type="button"
            data-pressable=""
            onClick={() => handleZoomBy(0.86)}
            aria-label="Diminuir zoom da árvore"
            className="inline-flex h-9 w-9 items-center justify-center text-z-ink2 hover:text-z-paper"
          >
            <ZoomOut className="h-4 w-4" aria-hidden="true" />
          </button>
          <span className="tabular-nums min-w-[3.2rem] text-center font-anton text-[14px] text-z-paper">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            data-pressable=""
            onClick={() => handleZoomBy(1.16)}
            aria-label="Aumentar zoom da árvore"
            className="inline-flex h-9 w-9 items-center justify-center text-z-ink2 hover:text-z-paper"
          >
            <ZoomIn className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            data-pressable=""
            onClick={handleResetView}
            aria-label="Ajustar árvore na tela"
            title="Centralizar e ajustar (100%)"
            className="inline-flex h-9 w-9 items-center justify-center border-l-[2px] border-z-rule text-z-ink2 hover:text-z-paper"
          >
            <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Lista acessível (mobile / teclado rápido) */}
      {showListOverlay ? (
        <div
          aria-label="Lista de alas e moradores do Castelo"
          className="zine-drop z-panel z-panel--shadow absolute right-4 top-4 z-30 max-h-[70dvh] w-[min(92vw,336px)] overflow-y-auto"
          style={{ overscrollBehavior: 'contain' }}
        >
          <div className="flex items-center justify-between border-b-[3px] border-z-rule px-3.5 py-2.5">
            <h3 className="font-anton text-[17px] text-z-app">
              Alas e contatos ({nodes.length})
            </h3>
            <button
              type="button"
              onClick={() => setShowListOverlay(false)}
              className="z-btn-ghost ctl-sm"
            >
              Fechar
            </button>
          </div>
          <ul className="divide-y-[2px] divide-z-rule">
            {nodes.map((node) => {
              const hidden = !isDm && (isHiddenStatus(node.status) || node.isHiddenFromViewer);
              const unknown = node.status === 'unknown';
              const isSelected = selectedNodeId === node.id;
              return (
                <li key={node.id}>
                  <button
                    type="button"
                    onClick={() => {
                      handleNodeActivate(node);
                      setShowListOverlay(false);
                    }}
                    className={`flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-[13px] ${
                      isSelected
                        ? 'bg-z-app text-z-black'
                        : 'text-z-ink2 hover:bg-surface-hover hover:text-z-paper'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      {hidden && unknown ? (
                        <HelpCircle className="h-3.5 w-3.5 shrink-0 text-z-ink3" aria-hidden="true" />
                      ) : hidden ? (
                        <Lock className="h-3.5 w-3.5 shrink-0 text-z-ink3" aria-hidden="true" />
                      ) : isDm && isHiddenStatus(node.status) ? (
                        <EyeOff className="h-3.5 w-3.5 shrink-0 text-z-app2" aria-hidden="true" />
                      ) : (
                        <span
                          aria-hidden="true"
                          className={`h-2 w-2 shrink-0 ${
                            isSelected
                              ? 'bg-z-black'
                              : node.status === 'active'
                                ? node.isResidentNode
                                  ? 'bg-z-app2'
                                  : 'bg-z-app'
                                : node.status === 'building'
                                  ? 'border-[2px] border-z-app'
                                  : node.status === 'available'
                                    ? 'bg-z-paper'
                                    : 'bg-z-empty'
                          }`}
                        />
                      )}
                      <span className="truncate font-anton text-[14px]">
                        {hidden ? (unknown ? UNKNOWN_TOOLTIP_TEXT : LOCKED_TOOLTIP_TEXT) : node.title}
                      </span>
                    </span>
                    <span className={`shrink-0 text-[13px] ${isSelected ? 'text-z-black' : 'text-z-ink3'}`}>
                      {hidden ? (unknown ? 'Desconhecida' : 'Trancada') : STATUS_LABELS[node.status]}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </div>
  );
};
