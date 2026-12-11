import { useEffect, useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { SPECIAL_MODELS } from '../catalog';

interface GltfModelProps {
  path: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number | [number, number, number];
  opacity?: number;
  tint?: string;
  castShadow?: boolean;
  receiveShadow?: boolean;
  /** Quando true, as malhas do modelo não interceptam cliques 3D (ex.: nuvens de Fog na visão DM). */
  ignoreRaycast?: boolean;
}

export function GltfModel({
  path,
  position,
  rotation,
  scale = 1,
  opacity = 1,
  tint,
  castShadow = true,
  receiveShadow = true,
  ignoreRaycast = false,
}: GltfModelProps) {
  const { scene } = useGLTF(path);

  const { cloned, clonedMaterials } = useMemo(() => {
    const clone = scene.clone(true);
    const needsCustomMaterial = opacity < 0.999 || Boolean(tint);
    const mats: THREE.Material[] = [];

    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = castShadow && opacity >= 0.5;
        mesh.receiveShadow = receiveShadow;
        if (ignoreRaycast) {
          mesh.raycast = () => undefined;
        }

        if (needsCustomMaterial && mesh.material) {
          const applyMat = (orig: THREE.Material) => {
            const mat = orig.clone() as THREE.MeshStandardMaterial;
            if (tint && mat.color) {
              mat.color = mat.color.clone().multiply(new THREE.Color(tint));
            }
            if (opacity < 0.999) {
              mat.transparent = true;
              mat.opacity = opacity;
              mat.depthWrite = opacity > 0.7;
            }
            mats.push(mat);
            return mat;
          };

          mesh.material = Array.isArray(mesh.material)
            ? mesh.material.map(applyMat)
            : applyMat(mesh.material);
        }
      }
    });

    return { cloned: clone, clonedMaterials: mats };
  }, [scene, opacity, tint, castShadow, receiveShadow, ignoreRaycast]);

  useEffect(() => {
    return () => {
      for (const mat of clonedMaterials) {
        mat.dispose();
      }
    };
  }, [clonedMaterials]);

  return (
    <primitive
      object={cloned}
      position={position}
      rotation={rotation}
      scale={scale}
    />
  );
}

// Pré-carrega os modelos estruturais mais usados
useGLTF.preload('/models/kaykit/tiles/base/hex_grass.gltf');
useGLTF.preload(SPECIAL_MODELS.pedestal);
useGLTF.preload(SPECIAL_MODELS.cloudBig);
useGLTF.preload(SPECIAL_MODELS.cloudSmall);
useGLTF.preload(SPECIAL_MODELS.partyFlag);
