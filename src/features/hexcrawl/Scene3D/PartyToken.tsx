import { Suspense, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { AxialCoord, HexTile } from '../../../types';
import { SPECIAL_MODELS } from '../catalog';
import { heightLevelToY, hexToWorld } from '../hexMath';
import { GltfModel } from './GltfModel';

interface PartyTokenProps {
  partyHex: AxialCoord;
  hexes: HexTile[];
}

/**
 * Peão do grupo com estandarte do KayKit + medalhão dourado + ponteiro cristal flutuante
 * para ser imediatamente visível mesmo sobre construções altas como castelos.
 */
export function PartyToken({ partyHex, hexes }: PartyTokenProps) {
  const groupRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const beaconRef = useRef<THREE.Mesh>(null);

  const currentHex = hexes.find((h) => h.q === partyHex.q && h.r === partyHex.r);
  const { x, z } = hexToWorld(partyHex.q, partyHex.r);
  const baseTopY = currentHex ? heightLevelToY(currentHex.heightLevel) : 0;

  // Posiciona na frente-direita do hex para ficar bem livre em frente a castelos/árvores
  const targetX = x + 0.66;
  const targetZ = z + 0.48;
  const targetY = baseTopY + 0.05;

  useFrame((state, delta) => {
    const g = groupRef.current;
    if (!g) return;
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    g.position.x = THREE.MathUtils.lerp(g.position.x, targetX, dt * 6);
    g.position.z = THREE.MathUtils.lerp(g.position.z, targetZ, dt * 6);
    g.position.y = THREE.MathUtils.lerp(g.position.y, targetY, dt * 6);

    if (ringRef.current) {
      const pulse = 1 + Math.sin(t * 3.2) * 0.12;
      ringRef.current.scale.set(pulse, pulse, 1);
    }

    if (beaconRef.current) {
      beaconRef.current.position.y = 2.05 + Math.sin(t * 3) * 0.12;
      beaconRef.current.rotation.y = t * 1.8;
    }
  });

  return (
    <group ref={groupRef} position={[targetX, targetY, targetZ]}>
      {/* Base circular dourada */}
      <mesh position={[0, 0.06, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.29, 0.34, 0.12, 24]} />
        <meshStandardMaterial color="#f59e0b" metalness={0.5} roughness={0.3} />
      </mesh>

      {/* Halo pulsante suave no solo */}
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}>
        <ringGeometry args={[0.35, 0.47, 24]} />
        <meshBasicMaterial color="#fde68a" transparent opacity={0.85} side={THREE.DoubleSide} />
      </mesh>

      {/* Estandarte vermelho do grupo */}
      <Suspense fallback={null}>
        <GltfModel
          path={SPECIAL_MODELS.partyFlag}
          position={[0, 0.1, 0]}
          scale={1.65}
          rotation={[0, Math.PI * 0.18, 0]}
        />
      </Suspense>

      {/* Ponteiro cristal dourado flutuante acima da bandeira */}
      <mesh ref={beaconRef} position={[0, 2.05, 0]} castShadow>
        <octahedronGeometry args={[0.17, 0]} />
        <meshStandardMaterial
          color="#fcd34d"
          emissive="#f59e0b"
          emissiveIntensity={0.7}
          metalness={0.4}
          roughness={0.25}
        />
      </mesh>
    </group>
  );
}
