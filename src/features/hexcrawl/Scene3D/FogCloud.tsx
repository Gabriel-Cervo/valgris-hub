import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { VisibilityState } from '../../../types';
import { SPECIAL_MODELS } from '../catalog';
import { GltfModel } from './GltfModel';

interface FogCloudProps {
  q: number;
  r: number;
  visibility: VisibilityState;
  isGmView: boolean;
  topY: number;
}

/**
 * Nuvens low-poly 3D do KayKit atuando como Fog of War com animação suave de dissipação.
 * - Jogador + hidden: nuvens densas cobrindo o hex.
 * - Jogador + rumored: nuvem pequena translúcida na lateral (sinaliza informação incompleta).
 * - Mestre + hidden: nuvem leve e translúcida elevada (para o Mestre enxergar o hex por baixo).
 * - terrain / populated: nuvens encolhem e sobem suavemente até desaparecer.
 */
export function FogCloud({ q, r, visibility, isGmView, topY }: FogCloudProps) {
  const groupRef = useRef<THREE.Group>(null);
  const scaleRef = useRef(visibility === 'hidden' ? 1 : visibility === 'rumored' ? 0.55 : 0);
  const seed = Math.abs(Math.sin(q * 19.3 + r * 47.7)) * Math.PI * 2;

  const targetScale =
    visibility === 'hidden'
      ? isGmView
        ? 0.55
        : 1.0
      : visibility === 'rumored'
        ? isGmView
          ? 0.35
          : 0.52
        : 0;

  const targetY =
    visibility === 'hidden'
      ? isGmView
        ? topY + 2.35
        : topY + 0.55
      : visibility === 'rumored'
        ? topY + 1.55
        : topY + 2.4;

  useFrame((state, delta) => {
    const g = groupRef.current;
    if (!g) return;
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    scaleRef.current = THREE.MathUtils.lerp(scaleRef.current, targetScale, dt * 5.2);
    const s = scaleRef.current;
    g.visible = s > 0.02;

    if (g.visible) {
      g.scale.setScalar(s);
      const bob = Math.sin(t * 1.15 + seed) * 0.08;
      g.position.y = THREE.MathUtils.lerp(g.position.y, targetY + bob, dt * 5.2);
      g.rotation.y = seed + Math.sin(t * 0.25 + seed) * 0.12;
    }
  });

  const opacity = isGmView ? 0.32 : visibility === 'rumored' ? 0.58 : 0.96;
  const tint = visibility === 'rumored' ? '#cbdcf5' : '#e6f0fb';

  return (
    <group ref={groupRef} position={[0, targetY, 0]}>
      <GltfModel
        path={SPECIAL_MODELS.cloudBig}
        position={[0, 0.15, 0]}
        scale={isGmView ? 0.78 : 0.95}
        opacity={opacity}
        tint={tint}
        castShadow={false}
        receiveShadow={false}
        ignoreRaycast={isGmView}
      />
      {!isGmView && visibility === 'hidden' && (
        <>
          <GltfModel
            path={SPECIAL_MODELS.cloudSmall}
            position={[0.52, -0.04, 0.36]}
            rotation={[0, 1.2, 0]}
            scale={0.82}
            opacity={opacity}
            tint="#dce8f8"
            castShadow={false}
            receiveShadow={false}
          />
          <GltfModel
            path={SPECIAL_MODELS.cloudSmall}
            position={[-0.48, 0.02, -0.32]}
            rotation={[0, 3.8, 0]}
            scale={0.76}
            opacity={opacity}
            tint="#eef5ff"
            castShadow={false}
            receiveShadow={false}
          />
        </>
      )}
    </group>
  );
}
