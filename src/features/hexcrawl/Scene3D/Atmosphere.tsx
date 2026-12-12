import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { AtmospherePreset } from '../../../types';

interface AtmosphereProps {
  preset: AtmospherePreset;
}

interface AtmosphereConfig {
  bg: string;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  sunColor: string;
  sunIntensity: number;
  sunPosition: [number, number, number];
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  ambientIntensity: number;
  fillColor: string;
  fillIntensity: number;
}

export const ATMOSPHERE_CONFIGS: Record<AtmospherePreset, AtmosphereConfig> = {
  sunny: {
    bg: '#84c5ea',
    fogColor: '#a6d7f0',
    fogNear: 36,
    fogFar: 76,
    sunColor: '#fff4d6',
    sunIntensity: 2.3,
    sunPosition: [16, 26, 14],
    hemiSky: '#dcf3ff',
    hemiGround: '#596e4b',
    hemiIntensity: 0.92,
    ambientIntensity: 0.36,
    fillColor: '#ffe3b3',
    fillIntensity: 0.38,
  },
  yule: {
    bg: '#6a89ad',
    fogColor: '#86a4c5',
    fogNear: 30,
    fogFar: 66,
    sunColor: '#ffecd1',
    sunIntensity: 2.05,
    sunPosition: [14, 20, 17],
    hemiSky: '#d4e7fc',
    hemiGround: '#3d5168',
    hemiIntensity: 0.98,
    ambientIntensity: 0.4,
    fillColor: '#9fc8f5',
    fillIntensity: 0.58,
  },
  twilight: {
    bg: '#16172d',
    fogColor: '#212240',
    fogNear: 25,
    fogFar: 58,
    sunColor: '#ff965e',
    sunIntensity: 1.85,
    sunPosition: [-18, 13, 16],
    hemiSky: '#7d85cc',
    hemiGround: '#1a182c',
    hemiIntensity: 0.8,
    ambientIntensity: 0.34,
    fillColor: '#6d7cff',
    fillIntensity: 0.52,
  },
};

function createSnowflakeTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.45, 'rgba(240, 248, 255, 0.85)');
    grad.addColorStop(1, 'rgba(224, 240, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function Snowfall() {
  const count = 480;
  const pointsRef = useRef<THREE.Points>(null);

  const snowTexture = useMemo(() => createSnowflakeTexture(), []);

  useEffect(() => {
    return () => {
      snowTexture.dispose();
    };
  }, [snowTexture]);

  const { positions, speeds, drifts } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const spd = new Float32Array(count);
    const drf = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 32;
      pos[i * 3 + 1] = Math.random() * 14 + 0.5;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 32;
      spd[i] = 0.65 + Math.random() * 1.05;
      drf[i] = Math.random() * Math.PI * 2;
    }
    return { positions: pos, speeds: spd, drifts: drf };
  }, []);

  useFrame((state, delta) => {
    const pts = pointsRef.current;
    if (!pts) return;
    const attr = pts.geometry.attributes.position as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    const t = state.clock.elapsedTime;
    const dt = Math.min(delta, 0.05);

    for (let i = 0; i < count; i++) {
      arr[i * 3 + 1] -= speeds[i] * dt;
      arr[i * 3] += Math.sin(t * 0.7 + drifts[i]) * 0.25 * dt;
      arr[i * 3 + 2] += Math.cos(t * 0.5 + drifts[i]) * 0.2 * dt;

      if (arr[i * 3 + 1] < -0.5) {
        arr[i * 3 + 1] = 13.5 + Math.random() * 2;
        arr[i * 3] = (Math.random() - 0.5) * 32;
        arr[i * 3 + 2] = (Math.random() - 0.5) * 32;
      }
    }
    attr.needsUpdate = true;
  });

  return (
    <points ref={pointsRef} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={count}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        map={snowTexture}
        color="#f6fbff"
        size={0.28}
        sizeAttenuation
        transparent
        opacity={0.85}
        alphaTest={0.01}
        depthWrite={false}
      />
    </points>
  );
}

const SHADOW_SIZE =
  typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches ? 1024 : 2048;

export function Atmosphere({ preset }: AtmosphereProps) {
  const cfg = ATMOSPHERE_CONFIGS[preset] ?? ATMOSPHERE_CONFIGS.yule;

  return (
    <>
      <color attach="background" args={[cfg.bg]} />
      <fog attach="fog" args={[cfg.fogColor, cfg.fogNear, cfg.fogFar]} />

      <ambientLight intensity={cfg.ambientIntensity} />
      <hemisphereLight args={[cfg.hemiSky, cfg.hemiGround, cfg.hemiIntensity]} />

      <directionalLight
        position={cfg.sunPosition}
        intensity={cfg.sunIntensity}
        color={cfg.sunColor}
        castShadow
        shadow-mapSize-width={SHADOW_SIZE}
        shadow-mapSize-height={SHADOW_SIZE}
        shadow-camera-near={2}
        shadow-camera-far={65}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
        shadow-bias={-0.0005}
      />

      <directionalLight
        position={[-14, 10, -12]}
        intensity={cfg.fillIntensity}
        color={cfg.fillColor}
      />

      {preset === 'yule' && <Snowfall />}
    </>
  );
}
