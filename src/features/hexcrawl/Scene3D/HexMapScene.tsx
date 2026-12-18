import { useEffect, useRef, useState } from 'react';
import { Canvas, events as r3fEvents, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { AlertTriangle, RotateCw } from 'lucide-react';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { HexMapData, HexTile } from '../../../types';
import { hexKey } from '../hexMath';
import { Atmosphere } from './Atmosphere';
import { HexCell3D } from './HexCell3D';
import { PartyToken } from './PartyToken';
import { PartyTrail } from './PartyTrail';
import { checkWebGLSupport, WebGLErrorBoundary } from './WebGLErrorBoundary';

interface HexMapSceneProps {
  map: HexMapData;
  isGmView: boolean;
  selectedKey: string | null;
  showLabels: boolean;
  suppressHtml: boolean;
  cameraResetTick: number;
  onSelectHex: (hex: HexTile | null) => void;
}

const DEFAULT_CAM_POS = new THREE.Vector3(0, 15.8, 16.8);
const DEFAULT_CAM_TARGET = new THREE.Vector3(0, 0.35, 0);

/**
 * Base hexagonal chanfrada de diorama alinhada exatamente (+30°) com os 6 lados
 * do disco de hexágonos pointy-top — acabamento em obsidiana e latão envelhecido.
 */
function DioramaPlinth({ radius }: { radius: number }) {
  const outer = (radius + 0.92) * 2.12;
  return (
    <group position={[0, -1.25, 0]} rotation={[0, Math.PI / 6, 0]}>
      {/* Corpo principal de obsidiana neutra-quente */}
      <mesh receiveShadow>
        <cylinderGeometry args={[outer, outer * 1.04, 0.85, 6]} />
        <meshStandardMaterial color="#111014" roughness={0.88} metalness={0.14} />
      </mesh>
      {/* Topo da mesa em pedra escura */}
      <mesh position={[0, 0.43, 0]} receiveShadow>
        <cylinderGeometry args={[outer * 0.985, outer * 0.985, 0.04, 6]} />
        <meshStandardMaterial color="#1a181e" roughness={0.76} metalness={0.18} />
      </mesh>
      {/* Filete discreto em latão envelhecido emoldurando o tabuleiro */}
      <mesh position={[0, 0.452, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 6]}>
        <ringGeometry args={[outer * 0.974, outer * 0.992, 6]} />
        <meshStandardMaterial
          color="#b89348"
          metalness={0.58}
          roughness={0.42}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}

function CameraController({ resetTick }: { resetTick: number }) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const animatingRef = useRef(false);
  const { camera } = useThree();

  useEffect(() => {
    if (resetTick > 0) {
      animatingRef.current = true;
    }
  }, [resetTick]);

  useFrame((_, delta) => {
    if (!animatingRef.current || !controlsRef.current) return;
    const dt = Math.min(delta, 0.05);
    camera.position.lerp(DEFAULT_CAM_POS, dt * 6);
    controlsRef.current.target.lerp(DEFAULT_CAM_TARGET, dt * 6);
    controlsRef.current.update();

    if (
      camera.position.distanceTo(DEFAULT_CAM_POS) < 0.08 &&
      controlsRef.current.target.distanceTo(DEFAULT_CAM_TARGET) < 0.08
    ) {
      animatingRef.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minDistance={7}
      maxDistance={36}
      maxPolarAngle={Math.PI / 2.25}
      minPolarAngle={0.28}
      target={[DEFAULT_CAM_TARGET.x, DEFAULT_CAM_TARGET.y, DEFAULT_CAM_TARGET.z]}
      onStart={() => {
        animatingRef.current = false;
      }}
    />
  );
}

/**
 * Gerencia o ciclo de vida do WebGLRenderer (limpeza de listas e detecção de context lost)
 * ao desmontar a aba Mapa 3D.
 */
function RendererLifecycle({ onContextLost }: { onContextLost: () => void }) {
  const { gl } = useThree();

  useEffect(() => {
    const domElement = gl.domElement;
    const handleContextLost = (event: Event) => {
      event.preventDefault();
      onContextLost();
    };

    domElement.addEventListener('webglcontextlost', handleContextLost, false);

    return () => {
      domElement.removeEventListener('webglcontextlost', handleContextLost, false);
      gl.renderLists.dispose();
      document.body.style.cursor = 'auto';
    };
  }, [gl, onContextLost]);

  return null;
}

/** Celular/tablet (toque): menos pixels, sem antialias e sombra mais leve para poupar GPU e bateria */
const LOW_POWER =
  typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;

export function HexMapScene({
  map,
  isGmView,
  selectedKey,
  showLabels,
  suppressHtml,
  cameraResetTick,
  onSelectHex,
}: HexMapSceneProps) {
  const [webglSupported] = useState<boolean>(() => checkWebGLSupport());
  const [contextLost, setContextLost] = useState(false);
  const [canvasKey, setCanvasKey] = useState(0);

  const handleRetry = () => {
    setContextLost(false);
    setCanvasKey((k) => k + 1);
  };

  if (!webglSupported || contextLost) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-void p-6">
        <div className="z-panel max-w-md p-6 text-center">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-[2px] border border-crimson-line bg-crimson-wash text-crimson-text">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="mt-4 font-display text-[22px] font-semibold leading-tight text-ink">
            {contextLost ? 'Contexto WebGL interrompido' : 'WebGL indisponível'}
          </h2>
          <p className="mt-2 text-[14px] leading-relaxed text-ink-secondary">
            {contextLost
              ? 'A GPU liberou o contexto 3D desta aba. Recarregue o tabuleiro para continuar.'
              : 'Este navegador ou dispositivo não oferece suporte a WebGL para exibir o mapa 3D.'}
          </p>
          <button
            type="button"
            onClick={handleRetry}
            className="z-btn-primary ctl-lg mt-5 gap-2"
          >
            <RotateCw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Recarregar cena 3D
          </button>
        </div>
      </div>
    );
  }

  return (
    <WebGLErrorBoundary onRetry={handleRetry}>
      <div className="h-full w-full">
        <Canvas
          key={canvasKey}
          shadows
          dpr={LOW_POWER ? 1 : [1, 1.5]}
          gl={{ antialias: !LOW_POWER, powerPreference: 'high-performance' }}
          camera={{
            position: [DEFAULT_CAM_POS.x, DEFAULT_CAM_POS.y, DEFAULT_CAM_POS.z],
            fov: 36,
            near: 0.5,
            far: 140,
          }}
          events={(store) => {
            const manager = r3fEvents(store);
            return {
              ...manager,
              connect: (target) => {
                if (target) manager.connect?.(target);
              },
            };
          }}
          onPointerMissed={() => onSelectHex(null)}
        >
          <RendererLifecycle onContextLost={() => setContextLost(true)} />
          <Atmosphere preset={map.atmosphere} />

          <group>
            <DioramaPlinth radius={map.radius} />

            {map.hexes.map((hex) => {
              const key = hexKey(hex.q, hex.r);
              return (
                <HexCell3D
                  key={key}
                  hex={hex}
                  isGmView={isGmView}
                  isSelected={selectedKey === key}
                  showLabels={showLabels}
                  suppressHtml={suppressHtml}
                  atmosphere={map.atmosphere}
                  onSelect={onSelectHex}
                />
              );
            })}

            <PartyTrail trail={map.trail} hexes={map.hexes} isGmView={isGmView} />
            <PartyToken partyHex={map.partyHex} hexes={map.hexes} />
          </group>

          <CameraController resetTick={cameraResetTick} />
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
}
