import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { EyeOff, List, Lock, Maximize2, ZoomIn, ZoomOut } from 'lucide-react';
import type { CastleNodeStatus } from '../../types';
import { CastleEngravedIcon } from './CastleIcons';
import { CastleNodeTooltip } from './CastleNodeTooltip';
import {
  LOCKED_TOOLTIP_TEXT,
  STATUS_LABELS,
  computeDynamicViewBox,
  computeFiligreePaths,
  type DisplayCastleNode,
} from './castleUtils';

const MIN_ZOOM = 0.65;
const MAX_ZOOM = 3.5;
const MOBILE_START_ZOOM = 2.6;

export interface CastleRadialTreeProps {
  nodes: DisplayCastleNode[];
  isDm: boolean;
  selectedNodeId: string | null;
  onSelectNode: (node: DisplayCastleNode | null) => void;
  onQuickStatusChange?: (node: DisplayCastleNode, status: CastleNodeStatus) => void;
  onOpenDmEditor?: (node: DisplayCastleNode) => void;
}

/** Quebra rótulos longos em até 2 linhas equilibradas em sentence case para Cormorant Garamond */
function splitLabelLines(title: string, maxChars = 20): string[] {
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

/**
 * Ornamento central barroco em duas camadas (sub-teia azul-noite + gravura azul-real luminoso)
 * evocando a rede orgânica atrás de "Reforma Inicial" na foto de referência.
 */
const CentralFiligreeMandala: React.FC = () => (
  <g aria-hidden="true" className="pointer-events-none select-none">
    {/* Camada 1: Sub-teia barroca profunda em azul-noite */}
    <g fill="none" stroke="#0E2257" strokeLinecap="round" strokeLinejoin="round" opacity="0.72">
      <path
        d="M 0 -205 C 58 -172, 92 -112, 74 -40 C 138 -72, 208 -52, 244 0 C 208 52, 138 72, 74 40 C 92 112, 58 172, 0 205"
        strokeWidth="5.4"
      />
      <path
        d="M 0 -205 C -58 -172, -92 -112, -74 -40 C -138 -72, -208 -52, -244 0 C -208 52, -138 72, -74 40 C -92 112, -58 172, 0 205"
        strokeWidth="5.4"
      />
      {/* Acantos e folhas góticas de fundo */}
      <path
        d="M -148 -136 C -82 -94, -44 -52, 0 -118 C 44 -52, 82 -94, 148 -136"
        strokeWidth="4.2"
      />
      <path
        d="M -148 136 C -82 94, -44 52, 0 118 C 44 52, 82 94, 148 136"
        strokeWidth="4.2"
      />
      <path
        d="M -195 -48 C -135 -18, -96 -68, -62 -116 M 195 -48 C 135 -18, 96 -68, 62 -116"
        strokeWidth="3.2"
      />
      <path
        d="M -195 48 C -135 18, -96 68, -62 116 M 195 48 C 135 18, 96 68, 62 116"
        strokeWidth="3.2"
      />
    </g>

    {/* Camada 2: Filigrana principal simétrica em Azul-Real Gravura (#2460E8 -> #5E9BFF) */}
    <g
      fill="none"
      stroke="url(#valgris-filigree-grad)"
      strokeLinecap="round"
      filter="url(#valgris-filigree-glow)"
    >
      {/* Coroa ogival central e gavinhas espelhadas */}
      <path
        d="M 0 -152 C 30 -122, 48 -90, 50 -56 C 84 -64, 118 -50, 142 -24 C 106 -30, 80 -16, 70 0 C 80 16, 106 30, 142 24 C 118 50, 84 64, 50 56 C 48 90, 30 122, 0 152"
        strokeWidth="2.5"
      />
      <path
        d="M 0 -152 C -30 -122, -48 -90, -50 -56 C -84 -64, -118 -50, -142 -24 C -106 -30, -80 -16, -70 0 C -80 16, -106 30, -142 24 C -118 50, -84 64, -50 56 C -48 90, -30 122, 0 152"
        strokeWidth="2.5"
      />

      {/* Volutas barrocas laterais duplas */}
      <path
        d="M 74 -14 C 114 -38, 152 -74, 174 -48 C 188 -32, 166 -10, 144 -20 Q 132 -26, 142 -36"
        strokeWidth="1.9"
      />
      <path
        d="M -74 -14 C -114 -38, -152 -74, -174 -48 C -188 -32, -166 -10, -144 -20 Q -132 -26, -142 -36"
        strokeWidth="1.9"
      />
      <path
        d="M 74 14 C 114 38, 152 74, 174 48 C 188 32, 166 10, 144 20 Q 132 26, 142 36"
        strokeWidth="1.9"
      />
      <path
        d="M -74 14 C -114 38, -152 74, -174 48 C -188 32, -166 10, -144 20 Q -132 26, -142 36"
        strokeWidth="1.9"
      />

      {/* Coroa superior e raízes inferiores */}
      <path
        d="M 0 -152 C -18 -176, -38 -166, -26 -144 M 0 -152 C 18 -176, 38 -166, 26 -144"
        strokeWidth="1.8"
      />
      <path
        d="M 0 152 C -20 180, -42 168, -28 146 M 0 152 C 20 180, 42 168, 28 146"
        strokeWidth="1.8"
      />
    </g>

    {/* Halo radial contido apenas sob a gravura central */}
    <circle cx="0" cy="0" r="68" fill="url(#valgris-center-halo)" />
  </g>
);

export const CastleRadialTree: React.FC<CastleRadialTreeProps> = ({
  nodes,
  isDm,
  selectedNodeId,
  onSelectNode,
  onQuickStatusChange,
  onOpenDmEditor,
}) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [focusedId, setFocusedId] = useState<string | null>(null);
  // No celular a árvore inteira vira um grão: abre aproximada no coração do castelo (arraste e pinça para navegar)
  const [zoom, setZoom] = useState<number>(() =>
    typeof window !== 'undefined' && window.matchMedia('(max-width: 639px)').matches ? MOBILE_START_ZOOM : 1
  );
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState<boolean>(false);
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
  const edges = useMemo(() => computeFiligreePaths(nodes), [nodes]);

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
    setZoom((prev) => Number(Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, prev * factor)).toFixed(2)));
  }, []);

  const handleWheel = useCallback((event: React.WheelEvent<SVGSVGElement>) => {
    if (Math.abs(event.deltaY) < 1) return;
    if (event.ctrlKey || event.metaKey) {
      event.preventDefault();
      const factor = event.deltaY < 0 ? 1.12 : 0.89;
      setZoom((prev) => Number(Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, prev * factor)).toFixed(2)));
    }
  }, []);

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
        setZoom(Number(Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, pinch.zoom * ratio)).toFixed(2)));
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
      const viewH = baseViewBox.height / zoom;
      const dxSvg = (dxScreen / rect.width) * viewW;
      const dySvg = (dyScreen / rect.height) * viewH;

      origin.dxSvg = dxSvg;
      origin.dySvg = dySvg;
      panLayerRef.current.setAttribute('transform', `translate(${dxSvg.toFixed(1)}, ${dySvg.toFixed(1)})`);
    },
    [baseViewBox.height, baseViewBox.width, zoom]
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
    const h = baseViewBox.height / zoom;
    const cx = baseViewBox.x + baseViewBox.width / 2 + pan.x;
    const cy = baseViewBox.y + baseViewBox.height / 2 + pan.y;
    return `${(cx - w / 2).toFixed(1)} ${(cy - h / 2).toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`;
  }, [baseViewBox, pan.x, pan.y, zoom]);

  const handleNodeActivate = useCallback(
    (node: DisplayCastleNode) => {
      if (selectedNodeId === node.id) {
        if (isDm && onOpenDmEditor) {
          onOpenDmEditor(node);
        } else {
          onSelectNode(null);
        }
        return;
      }
      onSelectNode(node);
      if (isDm && onOpenDmEditor) {
        onOpenDmEditor(node);
      }
    },
    [isDm, onOpenDmEditor, onSelectNode, selectedNodeId]
  );

  return (
    <div
      className="castle-stage relative flex flex-1 flex-col overflow-hidden select-none"
      style={{
        minHeight: 'calc(100dvh - 6.75rem - var(--mobile-nav-h))',
        backgroundColor: '#060608',
        backgroundImage: [
          /* Fissuras / névoa atmosférica sutil carmesim-ferrugem e índigo nas extremidades laterais (fiel à foto) */
          'radial-gradient(ellipse 34% 44% at 6% 74%, rgba(145, 24, 30, 0.16), transparent 68%)',
          'radial-gradient(ellipse 28% 36% at 22% 18%, rgba(145, 24, 30, 0.11), transparent 66%)',
          'radial-gradient(ellipse 32% 40% at 94% 76%, rgba(145, 24, 30, 0.14), transparent 66%)',
          'radial-gradient(ellipse 38% 48% at 92% 22%, rgba(22, 48, 128, 0.17), transparent 68%)',
          'radial-gradient(ellipse 36% 42% at 10% 28%, rgba(22, 48, 128, 0.15), transparent 68%)',
          /* Vinheta central profunda mantendo o centro escuro para contraste da gravura */
          'radial-gradient(ellipse 56% 52% at 50% 50%, rgba(18, 42, 110, 0.10), transparent 72%)',
        ].join(', '),
      }}
    >
      {/* Granulação mineral orgânica (substitui dot-grid SaaS) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.05]"
        style={{
          backgroundImage:
            'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'180\' height=\'180\' viewBox=\'0 0 180 180\'%3E%3Cfilter id=\'g\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.85\' numOctaves=\'3\' stitchTiles=\'stitch\'/%3E%3C/filter%3E%3Crect width=\'180\' height=\'180\' filter=\'url(%23g)\'/%3E%3C/svg%3E")',
          backgroundRepeat: 'repeat',
          backgroundSize: '180px 180px',
        }}
      />

      {/* Estilos locais de interação (sem pulse infinito nem transition: all; hover protegido por pointer: fine) */}
      <style>{`
        .castle-node-scale {
          transition: transform 180ms cubic-bezier(0.23, 1, 0.32, 1);
          transform-box: fill-box;
          transform-origin: center;
        }
        @media (hover: hover) and (pointer: fine) {
          .castle-node-group:hover .castle-node-scale {
            transform: scale(1.06);
          }
        }
        .castle-node-group:focus-visible .castle-node-scale {
          transform: scale(1.06);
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

      {/* Palco SVG Widescreen 16:9 */}
      <svg
        ref={svgRef}
        viewBox={currentViewBox}
        preserveAspectRatio="xMidYMid meet"
        role="group"
        aria-label="Árvore radial de melhorias do Castelo de Valgris"
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onPointerLeave={handlePointerEnd}
        className={`relative z-10 h-full w-full flex-1 ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
        style={{ minHeight: 'min(76dvh, 690px)', touchAction: 'none' }}
      >
        <defs>
          {/* Gradiente Azul-Real Gravura das filigranas ativas */}
          <linearGradient id="valgris-filigree-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1D4FD6" />
            <stop offset="50%" stopColor="#2864E6" />
            <stop offset="100%" stopColor="#6096FF" />
          </linearGradient>

          {/* Azul-ferro sóbrio para ramos disponíveis */}
          <linearGradient id="valgris-available-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#263B63" />
            <stop offset="100%" stopColor="#4F70AA" />
          </linearGradient>

          {/* Halo radial central contido */}
          <radialGradient id="valgris-center-halo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#2864E6" stopOpacity="0.30" />
            <stop offset="60%" stopColor="#102454" stopOpacity="0.10" />
            <stop offset="100%" stopColor="#060608" stopOpacity="0" />
          </radialGradient>

          {/* Halo contido apenas sob gravuras ativas */}
          <radialGradient id="valgris-node-halo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#2864E6" stopOpacity="0.28" />
            <stop offset="68%" stopColor="#102454" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#060608" stopOpacity="0" />
          </radialGradient>

          {/* Glow focado exclusivamente nos ramos desbloqueados/ativos */}
          <filter id="valgris-filigree-glow" x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="2.6" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {/* Aura contida na gravura de nós ativos */}
          <filter id="valgris-node-glow" x="-35%" y="-35%" width="170%" height="170%">
            <feGaussianBlur stdDeviation="3.4" result="blur" />
            <feColorMatrix
              in="blur"
              type="matrix"
              values="0 0 0 0 0.16  0 0 0 0 0.39  0 0 0 0 0.90  0 0 0 0.65 0"
              result="blueGlow"
            />
            <feMerge>
              <feMergeNode in="blueGlow" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Camada móvel controlada por ref durante arraste */}
        <g ref={panLayerRef}>
          {/* Veios sutis de fissura orgânica nas bordas do canvas SVG */}
          <g aria-hidden="true" fill="none" strokeLinecap="round" opacity="0.26">
            <path
              d="M -730 -240 C -660 -190, -640 -120, -695 -40 C -725 15, -675 110, -720 210"
              stroke="#5A151A"
              strokeWidth="1.4"
            />
            <path
              d="M 730 -210 C 675 -135, 695 -60, 645 25 C 615 78, 680 155, 725 240"
              stroke="#142C66"
              strokeWidth="1.4"
            />
          </g>

          {/* Mandala barroca central atrás do Castelo de Valgris */}
          <CentralFiligreeMandala />

          {/* Camada 1 dos ramos: sub-teia profunda atrás da gravura principal */}
          <g aria-hidden="true" fill="none" strokeLinecap="round">
            {edges.map((edge) => {
              if (edge.status === 'locked') return null;
              return (
                <path
                  key={`under-${edge.id}`}
                  d={edge.underWebPath}
                  stroke={edge.status === 'active' ? '#0E2257' : '#141B2D'}
                  strokeWidth={edge.status === 'active' ? 5.2 : 3.0}
                  opacity={edge.status === 'active' ? 0.65 : 0.4}
                />
              );
            })}
          </g>

          {/* Camada 2 dos ramos: filigrana principal + filamento trançado + volutas barrocas */}
          <g aria-hidden="true">
            {edges.map((edge) => {
              const isActiveEdge = edge.status === 'active';
              const isAvailableEdge = edge.status === 'available';
              const isHighlighted =
                activeNode !== null &&
                (edge.fromId === activeNode.id || edge.toId === activeNode.id);

              const mainStroke = isActiveEdge
                ? 'url(#valgris-filigree-grad)'
                : isAvailableEdge
                  ? 'url(#valgris-available-grad)'
                  : '#252730';

              const secondaryStroke = isActiveEdge
                ? '#6096FF'
                : isAvailableEdge
                  ? '#476496'
                  : '#1B1C22';

              return (
                <g
                  key={edge.id}
                  opacity={isActiveEdge ? 1 : isAvailableEdge ? 0.72 : isHighlighted && isDm ? 0.68 : 0.42}
                  filter={isActiveEdge ? 'url(#valgris-filigree-glow)' : undefined}
                >
                  <path
                    d={edge.mainPath}
                    fill="none"
                    stroke={mainStroke}
                    strokeWidth={isActiveEdge ? (isHighlighted ? 3.8 : 3.2) : isAvailableEdge ? 2.1 : 1.6}
                    strokeLinecap="round"
                  />
                  <path
                    d={edge.secondaryPath}
                    fill="none"
                    stroke={secondaryStroke}
                    strokeWidth={isActiveEdge ? 1.35 : 0.95}
                    strokeLinecap="round"
                    opacity={isActiveEdge ? 0.78 : 0.48}
                  />
                  {edge.scrollPaths.map((scroll, idx) => (
                    <path
                      key={idx}
                      d={scroll}
                      fill="none"
                      stroke={mainStroke}
                      strokeWidth={isActiveEdge ? 1.75 : 1.15}
                      strokeLinecap="round"
                    />
                  ))}
                  {edge.budPoints.map((pt, idx) => (
                    <circle
                      key={idx}
                      cx={pt.x}
                      cy={pt.y}
                      r={isActiveEdge ? pt.r : pt.r * 0.75}
                      fill={isActiveEdge ? '#93B8FF' : secondaryStroke}
                    />
                  ))}
                </g>
              );
            })}
          </g>

          {/* Nós interativos da árvore */}
          <g>
            {nodes.map((node) => {
              const isRoot = node.parentIds.length === 0 || node.branch === 'nucleo';
              const isHiddenLocked = !isDm && (node.status === 'locked' || node.isHiddenFromViewer);
              const isActive = node.status === 'active';
              const isAvailable = node.status === 'available';
              const isSelected = selectedNodeId === node.id;
              const isFocused = focusedId === node.id;
              const isHovered = hoveredId === node.id || isFocused;

              const backdropRadius = isRoot ? 38 : node.isResidentNode ? 28 : 28;
              const iconSize = isRoot ? 60 : 46;
              const labelOffset = isRoot ? 46 : node.isResidentNode ? 42 : 40;

              // Sentence case em Cormorant Garamond (NUNCA vaza título de nó bloqueado para jogadores)
              const labelLines = isHiddenLocked
                ? []
                : splitLabelLines(node.title, isRoot ? 24 : 20);
              const shortHint = isHiddenLocked
                ? ''
                : isAvailable && node.costSilver
                  ? `${node.costSilver} ${node.costSilver === 1 ? 'prata' : 'pratas'}`
                  : node.subtitle ?? '';

              const hintText = shortHint && shortHint.length > 30 ? `${shortHint.slice(0, 29)}…` : shortHint;
              // Nome = o texto que aparece no mapa (WCAG 2.5.3, rótulo no nome); o estado vai no <desc>.
              // Nó bloqueado sem rótulo visível mantém o aria-label explicativo.
              const ariaLabel = isHiddenLocked ? LOCKED_TOOLTIP_TEXT : undefined;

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
                  onMouseEnter={() => setHoveredId(node.id)}
                  onMouseLeave={() => setHoveredId((prev) => (prev === node.id ? null : prev))}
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

                  {/* Alvo de toque amplo */}
                  <circle r={backdropRadius + 20} fill="transparent" />

                  <g className="castle-node-scale">
                    {/* Aura azul-real contida exclusivamente em nós ativos */}
                    {(isActive || isSelected) && !isHiddenLocked ? (
                      <circle r={backdropRadius + (isSelected ? 18 : 12)} fill="url(#valgris-node-halo)" />
                    ) : null}

                    {/* Fundo escuro recuado para separar a gravura das linhas de filigrana sem criar gaiola */}
                    <circle
                      r={backdropRadius}
                      fill="#060608"
                      fillOpacity="0.9"
                    />

                    {/* Berço ornamental aberto em filigrana (varia entre raiz, ala e morador — sem caixas repetitivas) */}
                    {isRoot ? (
                      <g
                        fill="none"
                        stroke="#2864E6"
                        strokeWidth="1.8"
                        filter="url(#valgris-filigree-glow)"
                      >
                        <path d="M -38 20 C -48 2, -40 -26, 0 -46 C 40 -26, 48 2, 38 20" />
                        <path d="M -28 28 Q 0 40 28 28" stroke="#6096FF" strokeWidth="1.4" />
                      </g>
                    ) : node.isResidentNode ? (
                      <g
                        fill="none"
                        stroke={
                          isHiddenLocked
                            ? '#27262E'
                            : isActive
                              ? '#2864E6'
                              : isAvailable
                                ? '#5A75A6'
                                : '#3B3A42'
                        }
                        strokeWidth={isActive ? 1.6 : 1.2}
                      >
                        {/* Arco duplo delicado nas laterais da máscara */}
                        <path d="M -18 -24 C -30 -10, -30 10, -18 24" />
                        <path d="M 18 -24 C 30 -10, 30 10, 18 24" />
                      </g>
                    ) : (
                      <g
                        fill="none"
                        stroke={
                          isHiddenLocked
                            ? '#25262E'
                            : isActive
                              ? '#2864E6'
                              : isAvailable
                                ? '#4D6999'
                                : '#35343C'
                        }
                        strokeWidth={isActive ? 1.5 : 1.15}
                        opacity={isHiddenLocked ? 0.65 : isActive ? 0.92 : 0.7}
                      >
                        {/* Remates góticos abertos no topo e na base (sem fechar em losango tracejado) */}
                        <path d="M -20 -18 Q 0 -36 20 -18" />
                        <path d="M -20 18 Q 0 36 20 18" />
                      </g>
                    )}

                    {/* Anel nítido de seleção ou foco por teclado */}
                    {(isHovered || isSelected) ? (
                      <circle
                        r={backdropRadius + 8}
                        fill="none"
                        stroke={
                          isFocused
                            ? '#D6444C'
                            : isHiddenLocked
                              ? '#6E685F'
                              : '#6096FF'
                        }
                        strokeWidth={isFocused || isSelected ? 2 : 1.25}
                        opacity={isFocused || isSelected ? 0.92 : 0.65}
                      />
                    ) : null}

                    {/* Gravura de alto contraste (marfim chapado + corte preto + acento azul-real) */}
                    <g filter={isActive && !isHiddenLocked ? 'url(#valgris-node-glow)' : undefined}>
                      <CastleEngravedIcon
                        icon={node.resolvedIcon}
                        status={node.status}
                        isHiddenLocked={isHiddenLocked}
                        size={iconSize}
                      />
                    </g>

                    {/* Selo discreto em latão no canto superior direito para o DM quando bloqueada */}
                    {isDm && node.status === 'locked' ? (
                      <g transform="translate(24, -22)">
                        <circle r="9.5" fill="#09080A" stroke="#C49B48" strokeWidth="1.5" />
                        <path
                          d="M -3.2 -1 V -3.4 A 3.2 3.2 0 0 1 3.2 -3.4 V -1 M -4.2 -1 H 4.2 V 4.8 H -4.2 Z"
                          fill="none"
                          stroke="#C49B48"
                          strokeWidth="1.4"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </g>
                    ) : null}
                  </g>

                  {/* Rótulo em Cormorant Garamond sentence case (ausente em nós bloqueados para jogadores) */}
                  {labelLines.length > 0 ? (
                    <g transform={`translate(0, ${labelOffset})`}>
                      {labelLines.map((line, idx) => (
                        <text
                          key={idx}
                          x="0"
                          y={idx * (isRoot ? 22 : 18)}
                          textAnchor="middle"
                          className="font-display"
                          style={{
                            fontSize: isRoot ? '20px' : '16px',
                            fontWeight: 600,
                            letterSpacing: '0.02em',
                            fill: isActive
                              ? '#6096FF'
                              : isAvailable
                                ? '#ECE6DA'
                                : '#6E685F',
                            paintOrder: 'stroke',
                            stroke: '#060608',
                            strokeWidth: '4.5px',
                            strokeLinejoin: 'round',
                          }}
                        >
                          {line}
                        </text>
                      ))}
                      {shortHint ? (
                        <text
                          x="0"
                          y={labelLines.length * (isRoot ? 22 : 18) + 3}
                          textAnchor="middle"
                          style={{
                            fontSize: '11.5px',
                            fontWeight: 400,
                            fill: isActive ? '#C5BEB2' : '#968F84',
                            paintOrder: 'stroke',
                            stroke: '#060608',
                            strokeWidth: '3.5px',
                          }}
                        >
                          {hintText}
                        </text>
                      ) : null}
                    </g>
                  ) : null}
                </g>
              );
            })}
          </g>
        </g>
      </svg>

      {/* Lâmina editorial flutuante de detalhes */}
      {activeNode ? (
        <div
          className={`pointer-events-none fixed bottom-[calc(1rem+var(--mobile-nav-h))] left-4 z-30 max-w-[calc(100vw-2rem)] sm:absolute sm:bottom-5 sm:left-5 ${
            isDm && isPinned ? 'hidden lg:block' : 'block'
          }`}
        >
          <CastleNodeTooltip
            node={activeNode}
            isDm={isDm}
            pinned={isPinned}
            animateEntrance={animateTooltipEntrance}
            onClose={() => onSelectNode(null)}
            onQuickStatusChange={onQuickStatusChange}
            onEditNode={onOpenDmEditor}
          />
        </div>
      ) : null}

      {/* Controles secos de zoom e lista no canto inferior direito (rounded-[2px], divide-x) */}
      <div className="pointer-events-auto absolute bottom-4 right-4 z-20 flex items-center divide-x divide-line rounded-[2px] border border-line bg-void">
        <button
          type="button"
          data-pressable=""
          onClick={() => setShowListOverlay((prev) => !prev)}
          aria-pressed={showListOverlay}
          title="Alternar lista acessível de instalações"
          className={`inline-flex h-9 items-center gap-1.5 px-3 text-[13px] font-medium ${
            showListOverlay
              ? 'bg-surface-hover text-ink'
              : 'text-ink-secondary hover:bg-surface hover:text-ink'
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
            className="inline-flex h-9 w-9 items-center justify-center text-ink-secondary hover:bg-surface hover:text-ink"
          >
            <ZoomOut className="h-4 w-4" aria-hidden="true" />
          </button>
          <span className="tabular-nums min-w-[3.2rem] text-center text-[13px] text-ink-secondary">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            data-pressable=""
            onClick={() => handleZoomBy(1.16)}
            aria-label="Aumentar zoom da árvore"
            className="inline-flex h-9 w-9 items-center justify-center text-ink-secondary hover:bg-surface hover:text-ink"
          >
            <ZoomIn className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            data-pressable=""
            onClick={handleResetView}
            aria-label="Ajustar árvore na tela"
            title="Centralizar e ajustar (100%)"
            className="inline-flex h-9 w-9 items-center justify-center border-l border-line-subtle text-ink-secondary hover:bg-surface hover:text-ink"
          >
            <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Lista acessível em lâmina editorial seca (mobile / teclado rápido) */}
      {showListOverlay ? (
        <div
          aria-label="Lista de alas e moradores do Castelo"
          className="animate-dossier-in dossier-frame absolute right-4 top-4 z-30 max-h-[70dvh] w-[min(92vw,336px)] overflow-y-auto bg-[#100F13]/95 shadow-[0_24px_48px_-20px_rgba(0,0,0,0.88)]"
          style={{ overscrollBehavior: 'contain', transformOrigin: 'top right' }}
        >
          <div className="flex items-center justify-between border-b border-line px-3.5 py-2.5">
            <h3 className="font-display text-[17px] font-semibold text-ink">
              Alas e contatos ({nodes.length})
            </h3>
            <button
              type="button"
              onClick={() => setShowListOverlay(false)}
              className="btn-ghost px-2 py-1 text-[13px] text-ink-muted"
            >
              Fechar
            </button>
          </div>
          <ul className="divide-y divide-line-subtle">
            {nodes.map((node) => {
              const hidden = !isDm && (node.status === 'locked' || node.isHiddenFromViewer);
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
                        ? 'bg-surface-hover text-ink'
                        : 'text-ink-secondary hover:bg-surface hover:text-ink'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      {hidden ? (
                        <Lock className="h-3.5 w-3.5 shrink-0 text-ink-faint" aria-hidden="true" />
                      ) : isDm && node.status === 'locked' ? (
                        <EyeOff className="h-3.5 w-3.5 shrink-0 text-brass" aria-hidden="true" />
                      ) : (
                        <span
                          aria-hidden="true"
                          className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                            node.status === 'active'
                              ? 'bg-valgris-bright'
                              : node.status === 'available'
                                ? 'bg-ink-muted'
                                : 'bg-ink-faint'
                          }`}
                        />
                      )}
                      <span className="truncate font-medium">
                        {hidden ? LOCKED_TOOLTIP_TEXT : node.title}
                      </span>
                    </span>
                    <span className="shrink-0 text-[13px] text-ink-muted">
                      {hidden ? 'Bloqueada' : STATUS_LABELS[node.status]}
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
