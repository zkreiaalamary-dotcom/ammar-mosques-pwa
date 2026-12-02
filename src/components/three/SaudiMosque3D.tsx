import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, OrbitControls, Stars } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { LightingPreset, MosqueZoneId, Need, QualityTier } from '@/db/schema';
import { ZONE_LABELS } from '@/db/seed';
import { MOSQUE_ZONE_SPECS, isWebGLAvailable } from './mosqueZones';
import { MosqueBlueprint2D } from './MosqueBlueprint2D';

export interface SaudiMosque3DProps {
  mosqueName: string;
  needs: Need[];
  selectedZone: MosqueZoneId | null;
  onSelectZone: (zone: MosqueZoneId) => void;
  lighting: LightingPreset;
  interiorMode: boolean;
  showHotspots: boolean;
  visualState: 'before' | 'live' | 'after';
  simulationRatio?: number; // 0..1 when running reconstruction simulator
  cinematicTour: boolean;
  onEndCinematicTour?: () => void;
  quality: QualityTier;
  motionEnabled: boolean;
  heightClass?: string;
}

const LIGHTING_CONFIGS: Record<
  LightingPreset,
  {
    sky: string;
    fog: string;
    sunColor: string;
    sunIntensity: number;
    sunPos: [number, number, number];
    ambientColor: string;
    ambientIntensity: number;
    nightFactor: number;
  }
> = {
  morning: {
    sky: '#E8E4DA',
    fog: '#EFE8DA',
    sunColor: '#FFE5BD',
    sunIntensity: 1.55,
    sunPos: [18, 12, 14],
    ambientColor: '#FDF7EA',
    ambientIntensity: 0.72,
    nightFactor: 0.15,
  },
  day: {
    sky: '#DCE8EC',
    fog: '#EAE6DC',
    sunColor: '#FFF7E8',
    sunIntensity: 1.85,
    sunPos: [12, 22, 10],
    ambientColor: '#FFFFFF',
    ambientIntensity: 0.78,
    nightFactor: 0,
  },
  sunset: {
    sky: '#D8B18B',
    fog: '#E4C5A6',
    sunColor: '#FF9F5A',
    sunIntensity: 1.45,
    sunPos: [-20, 7, 8],
    ambientColor: '#F3D2B3',
    ambientIntensity: 0.58,
    nightFactor: 0.45,
  },
  night: {
    sky: '#0E1714',
    fog: '#121D19',
    sunColor: '#7EA5C9',
    sunIntensity: 0.55,
    sunPos: [-12, 18, -10],
    ambientColor: '#294037',
    ambientIntensity: 0.52,
    nightFactor: 1,
  },
};

function useProceduralCarpetTexture() {
  return useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#234E3F';
      ctx.fillRect(0, 0, 512, 512);
      // Woven prayer rows (saff)
      for (let y = 0; y < 512; y += 64) {
        ctx.fillStyle = '#1D4235';
        ctx.fillRect(0, y, 512, 54);
        ctx.fillStyle = '#C2A26B';
        ctx.fillRect(0, y + 54, 512, 4);
        for (let x = 16; x < 512; x += 64) {
          ctx.strokeStyle = 'rgba(229, 207, 169, 0.25)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x, y + 48);
          ctx.lineTo(x, y + 18);
          ctx.quadraticCurveTo(x + 16, y + 6, x + 32, y + 18);
          ctx.lineTo(x + 32, y + 48);
          ctx.stroke();
        }
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);
}

function useLimestoneTexture() {
  return useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#F2ECE0';
      ctx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 1400; i++) {
        const x = (i * 73) % 256;
        const y = (i * 137) % 256;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(194,162,107,0.06)' : 'rgba(38,34,28,0.035)';
        ctx.fillRect(x, y, 3, 2);
      }
      ctx.strokeStyle = 'rgba(194,162,107,0.14)';
      ctx.lineWidth = 1;
      for (let y = 0; y < 256; y += 32) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(256, y);
        ctx.stroke();
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 2);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);
}

function PalmTreeInstances() {
  const positions: Array<[number, number, number]> = useMemo(
    () => [
      [-8.5, 0, 8.6],
      [8.5, 0, 8.6],
      [-8.5, 0, -5.2],
      [8.5, 0, -5.2],
    ],
    [],
  );

  const frondAngles = useMemo(() => [0, 1, 2, 3, 4, 5].map((i) => (i * Math.PI) / 3), []);

  return (
    <group>
      {positions.map(([x, y, z], idx) => (
        <group key={idx} position={[x, y, z]}>
          <mesh position={[0, 1.85, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.13, 0.23, 3.7, 8]} />
            <meshStandardMaterial color="#7C5E3E" roughness={0.9} />
          </mesh>
          <mesh position={[0, 3.72, 0]} castShadow>
            <sphereGeometry args={[0.24, 10, 8]} />
            <meshStandardMaterial color="#5E462E" roughness={0.85} />
          </mesh>
          {frondAngles.map((ang, fIdx) => (
            <group key={fIdx} position={[0, 3.75, 0]} rotation={[0, ang, 0]}>
              <mesh position={[0.72, 0.14, 0]} rotation={[0, 0, -0.36]} castShadow>
                <boxGeometry args={[1.45, 0.06, 0.34]} />
                <meshStandardMaterial color="#3A6B58" roughness={0.78} />
              </mesh>
              <mesh position={[1.45, -0.22, 0]} rotation={[0, 0, -0.82]} castShadow>
                <boxGeometry args={[0.85, 0.05, 0.24]} />
                <meshStandardMaterial color="#2D5948" roughness={0.82} />
              </mesh>
            </group>
          ))}
        </group>
      ))}
    </group>
  );
}

interface MosqueArchitectureProps {
  needs: Need[];
  selectedZone: MosqueZoneId | null;
  onSelectZone: (zone: MosqueZoneId) => void;
  lighting: LightingPreset;
  interiorMode: boolean;
  showHotspots: boolean;
  visualState: 'before' | 'live' | 'after';
  simulationRatio?: number;
  cinematicTour: boolean;
  onEndCinematicTour?: () => void;
  motionEnabled: boolean;
}

const TOUR_WAYPOINTS: Array<{ pos: [number, number, number]; target: [number, number, number]; zone: MosqueZoneId }> = [
  { pos: [14, 9.5, 16], target: [0, 2.5, 1], zone: 'court' },
  { pos: [-11, 11.5, 12], target: [-6.5, 7.5, 4.2], zone: 'minaret' },
  { pos: [0, 3.8, 12.5], target: [0, 2.5, 4.2], zone: 'entrance' },
  { pos: [4.5, 7.2, 5.5], target: [0, 1.4, -1.8], zone: 'men' },
  { pos: [0.5, 6.2, 3.8], target: [0, 3.6, -1.5], zone: 'lights' },
  { pos: [10.5, 5.5, 9.5], target: [5.6, 1.4, 4.5], zone: 'wudu' },
];

function MosqueSceneContent({
  needs,
  selectedZone,
  onSelectZone,
  lighting,
  interiorMode,
  showHotspots,
  visualState,
  simulationRatio,
  cinematicTour,
  onEndCinematicTour,
  motionEnabled,
}: MosqueArchitectureProps) {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const roofGroupRef = useRef<THREE.Group>(null);
  const carpetTex = useProceduralCarpetTexture();
  const stoneTex = useLimestoneTexture();
  const lightCfg = LIGHTING_CONFIGS[lighting];
  const tourClockRef = useRef(0);
  const cameraTargetRef = useRef(new THREE.Vector3(0, 2.2, 0));
  const cameraDesiredPosRef = useRef<THREE.Vector3 | null>(null);

  // Determine zone completion status
  const zoneStatusMap = useMemo(() => {
    const map = new Map<MosqueZoneId, { openCount: number; completedCount: number; priority: string; restored: boolean }>();
    const allZones = Object.keys(MOSQUE_ZONE_SPECS) as MosqueZoneId[];
    const publishedNeeds = needs.filter((n) => n.published);

    allZones.forEach((z, index) => {
      const zNeeds = publishedNeeds.filter((n) => n.zone === z);
      const openNeeds = zNeeds.filter((n) => n.executionStage === 'open');
      const completedNeeds = zNeeds.filter((n) => n.executionStage === 'completed');

      let restored = openNeeds.length === 0;
      if (visualState === 'before') restored = false;
      if (visualState === 'after') restored = true;
      if (typeof simulationRatio === 'number') {
        restored = index / allZones.length <= simulationRatio;
      }

      const priority = openNeeds.some((n) => n.priority === 'critical')
        ? 'critical'
        : openNeeds.some((n) => n.priority === 'high')
          ? 'high'
          : openNeeds.length > 0
            ? 'medium'
            : 'completed';

      map.set(z, {
        openCount: openNeeds.length,
        completedCount: completedNeeds.length,
        priority,
        restored,
      });
    });
    return map;
  }, [needs, visualState, simulationRatio]);

  const isZoneRestored = (z: MosqueZoneId) => zoneStatusMap.get(z)?.restored ?? true;

  // Move camera smoothly when selectedZone or interiorMode changes
  useEffect(() => {
    if (cinematicTour) return;
    if (selectedZone && MOSQUE_ZONE_SPECS[selectedZone]) {
      const spec = MOSQUE_ZONE_SPECS[selectedZone];
      cameraDesiredPosRef.current = new THREE.Vector3(...spec.cameraPos);
      cameraTargetRef.current.set(...spec.anchor);
    } else if (interiorMode) {
      cameraDesiredPosRef.current = new THREE.Vector3(8.4, 10.6, 9.4);
      cameraTargetRef.current.set(0, 1.5, -0.8);
    } else {
      cameraDesiredPosRef.current = new THREE.Vector3(17.5, 12.2, 20.5);
      cameraTargetRef.current.set(0, 3.0, 0.5);
    }
  }, [selectedZone, interiorMode, cinematicTour]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);

    // Smoothly lift roof in interior cutaway mode
    if (roofGroupRef.current) {
      const targetY = interiorMode ? 7.8 : 0;
      roofGroupRef.current.position.y = THREE.MathUtils.lerp(
        roofGroupRef.current.position.y,
        targetY,
        motionEnabled ? delta * 5.2 : 1,
      );
      roofGroupRef.current.visible = roofGroupRef.current.position.y < 7.5;
    }

    // Cinematic Tour spline choreography
    if (cinematicTour) {
      tourClockRef.current += delta * 0.24;
      const totalSegments = TOUR_WAYPOINTS.length;
      const t = tourClockRef.current;
      if (t >= totalSegments) {
        tourClockRef.current = 0;
        onEndCinematicTour?.();
        return;
      }
      const idx = Math.floor(t);
      const frac = t - idx;
      const curr = TOUR_WAYPOINTS[idx];
      const next = TOUR_WAYPOINTS[(idx + 1) % totalSegments];
      const smooth = frac * frac * (3 - 2 * frac);

      const pos = new THREE.Vector3(...curr.pos).lerp(new THREE.Vector3(...next.pos), smooth);
      const tgt = new THREE.Vector3(...curr.target).lerp(new THREE.Vector3(...next.target), smooth);
      camera.position.lerp(pos, 0.08);
      if (controlsRef.current) {
        controlsRef.current.target.lerp(tgt, 0.08);
        controlsRef.current.update();
      }
      return;
    }

    if (cameraDesiredPosRef.current) {
      camera.position.lerp(cameraDesiredPosRef.current, motionEnabled ? delta * 4.5 : 1);
      if (controlsRef.current) {
        controlsRef.current.target.lerp(cameraTargetRef.current, motionEnabled ? delta * 4.5 : 1);
        controlsRef.current.update();
      }
      if (camera.position.distanceTo(cameraDesiredPosRef.current) < 0.08) {
        cameraDesiredPosRef.current = null;
      }
    }
  });

  const zoneHighlight = (zone: MosqueZoneId) =>
    selectedZone === zone ? '#C2A26B' : '#000000';
  const zoneEmissiveIntensity = (zone: MosqueZoneId, base = 0) =>
    selectedZone === zone ? 0.35 : base;

  const acRestored = isZoneRestored('ac');
  const carpetRestored = isZoneRestored('carpet');
  const lightsRestored = isZoneRestored('lights');
  const booksRestored = isZoneRestored('books');
  const wuduRestored = isZoneRestored('wudu');
  const waterRestored = isZoneRestored('water');
  const speakerRestored = isZoneRestored('speaker');
  const domeRestored = isZoneRestored('dome');

  const warmLampIntensity =
    (lighting === 'night' ? 2.1 : lighting === 'sunset' ? 1.15 : 0.35) *
    (lightsRestored ? 1.25 : 0.3);

  const clickableHotspots = (Object.keys(MOSQUE_ZONE_SPECS) as MosqueZoneId[]).filter((z) => {
    const spec = MOSQUE_ZONE_SPECS[z];
    if (!showHotspots) return false;
    return interiorMode ? spec.interior : !spec.interior;
  });

  return (
    <>
      <color attach="background" args={[lightCfg.sky]} />
      <fog attach="fog" args={[lightCfg.fog, 26, 65]} />

      <ambientLight color={lightCfg.ambientColor} intensity={lightCfg.ambientIntensity} />
      <hemisphereLight
        color={lighting === 'night' ? '#365548' : '#FFF7E8'}
        groundColor={lighting === 'night' ? '#121916' : '#C8B99E'}
        intensity={lighting === 'night' ? 0.5 : 0.45}
      />
      <directionalLight
        color={lightCfg.sunColor}
        intensity={lightCfg.sunIntensity}
        position={lightCfg.sunPos}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={2}
        shadow-camera-far={55}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
      />

      {lighting === 'night' && (
        <Stars radius={45} depth={25} count={800} factor={3} saturation={0.1} fade />
      )}

      {/* Desert Sand Base & Stepped Plinth */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.25, 1.5]} receiveShadow>
        <planeGeometry args={[80, 80]} />
        <meshStandardMaterial color={lighting === 'night' ? '#19241E' : '#EAE1D0'} roughness={0.95} />
      </mesh>
      <mesh position={[0, -0.08, 1.8]} receiveShadow>
        <boxGeometry args={[17.5, 0.34, 21.5]} />
        <meshStandardMaterial map={stoneTex} color="#E9DFCE" roughness={0.85} />
      </mesh>

      {/* Courtyard (Saha) */}
      <group
        onClick={(e) => {
          e.stopPropagation();
          onSelectZone('court');
        }}
      >
        <mesh position={[0, 0.12, 7.6]} receiveShadow>
          <boxGeometry args={[13.6, 0.12, 7.2]} />
          <meshStandardMaterial
            color="#F5EFE4"
            roughness={0.62}
            emissive={zoneHighlight('court')}
            emissiveIntensity={zoneEmissiveIntensity('court')}
          />
        </mesh>
        {/* Octagonal Courtyard Fountain */}
        <mesh position={[0, 0.45, 7.8]} castShadow receiveShadow>
          <cylinderGeometry args={[1.45, 1.65, 0.55, 8]} />
          <meshStandardMaterial map={stoneTex} color="#EAE2D2" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.72, 7.8]}>
          <cylinderGeometry args={[1.15, 1.15, 0.08, 8]} />
          <meshStandardMaterial color="#3A6B58" roughness={0.18} metalness={0.25} />
        </mesh>
        {/* Courtyard Arcades */}
        {[-6.2, -3.1, 3.1, 6.2].map((x) => (
          <mesh key={x} position={[x, 1.9, 10.6]} castShadow receiveShadow>
            <boxGeometry args={[0.48, 3.4, 0.48]} />
            <meshStandardMaterial map={stoneTex} color="#F3ECE0" roughness={0.75} />
          </mesh>
        ))}
        <mesh position={[0, 3.8, 10.6]} castShadow>
          <boxGeometry args={[13.6, 0.45, 0.9]} />
          <meshStandardMaterial map={stoneTex} color="#E6D9C2" roughness={0.75} />
        </mesh>
      </group>

      <PalmTreeInstances />

      {/* Main Prayer Hall Floor & Carpet */}
      <mesh
        position={[0, 0.12, -1.5]}
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          onSelectZone('men');
        }}
      >
        <boxGeometry args={[11.6, 0.14, 9.6]} />
        <meshStandardMaterial color="#EFE7D8" roughness={0.75} />
      </mesh>

      {/* Prayer Carpet (Changes visually between faded Before and lush Sage Green After) */}
      <mesh
        position={[0, 0.21, -1.6]}
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          onSelectZone('carpet');
        }}
      >
        <boxGeometry args={[10.4, 0.05, 8.2]} />
        <meshStandardMaterial
          map={carpetTex}
          color={carpetRestored ? '#2B5B4A' : '#8A7665'}
          roughness={carpetRestored ? 0.88 : 0.98}
          emissive={zoneHighlight('carpet')}
          emissiveIntensity={zoneEmissiveIntensity('carpet')}
        />
      </mesh>

      {/* Mihrab & Minbar on Qibla (North -Z) wall */}
      <group
        position={[0, 0.2, -6.1]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectZone('men');
        }}
      >
        <mesh position={[0, 2.35, 0]} castShadow receiveShadow>
          <boxGeometry args={[11.6, 4.7, 0.42]} />
          <meshStandardMaterial map={stoneTex} color="#F4EEE2" roughness={0.72} />
        </mesh>
        {/* Mihrab Niche */}
        <mesh position={[0, 1.9, 0.28]} castShadow>
          <cylinderGeometry args={[1.05, 1.05, 3.5, 16, 1, false, 0, Math.PI]} />
          <meshStandardMaterial color="#C2A26B" roughness={0.42} metalness={0.35} />
        </mesh>
        {/* Minbar */}
        <mesh position={[1.7, 1.15, 0.65]} castShadow>
          <boxGeometry args={[0.75, 2.1, 1.2]} />
          <meshStandardMaterial color="#8B6843" roughness={0.62} />
        </mesh>
      </group>

      {/* Side Walls & Mashrabiya Windows */}
      <group
        onClick={(e) => {
          e.stopPropagation();
          onSelectZone('windows');
        }}
      >
        {/* East & West Main Walls */}
        <mesh position={[5.6, 2.55, -1.5]} castShadow receiveShadow>
          <boxGeometry args={[0.42, 4.7, 9.6]} />
          <meshStandardMaterial map={stoneTex} color="#F2ECE0" roughness={0.75} />
        </mesh>
        <mesh position={[-5.6, 2.55, -1.5]} castShadow receiveShadow>
          <boxGeometry args={[0.42, 4.7, 9.6]} />
          <meshStandardMaterial map={stoneTex} color="#F2ECE0" roughness={0.75} />
        </mesh>
        {/* Mashrabiya Glowing Windows */}
        {[-3.6, -1.2, 1.2].map((zPos) => (
          <React.Fragment key={zPos}>
            <mesh position={[5.84, 2.55, zPos]}>
              <boxGeometry args={[0.08, 2.0, 1.15]} />
              <meshStandardMaterial
                color="#C2A26B"
                emissive="#FFB95A"
                emissiveIntensity={lighting === 'night' ? 0.9 : 0.12}
              />
            </mesh>
            <mesh position={[-5.84, 2.55, zPos]}>
              <boxGeometry args={[0.08, 2.0, 1.15]} />
              <meshStandardMaterial
                color="#C2A26B"
                emissive="#FFB95A"
                emissiveIntensity={lighting === 'night' ? 0.9 : 0.12}
              />
            </mesh>
          </React.Fragment>
        ))}
      </group>

      {/* Front Wall & Grand Arched Entrance */}
      <group
        onClick={(e) => {
          e.stopPropagation();
          onSelectZone('entrance');
        }}
      >
        <mesh position={[-3.4, 2.55, 3.25]} castShadow receiveShadow>
          <boxGeometry args={[4.4, 4.7, 0.42]} />
          <meshStandardMaterial map={stoneTex} color="#F2ECE0" roughness={0.75} />
        </mesh>
        <mesh position={[3.4, 2.55, 3.25]} castShadow receiveShadow>
          <boxGeometry args={[4.4, 4.7, 0.42]} />
          <meshStandardMaterial map={stoneTex} color="#F2ECE0" roughness={0.75} />
        </mesh>
        {/* Grand Entrance Portal Frame */}
        <mesh position={[0, 3.85, 3.55]} castShadow>
          <boxGeometry args={[3.4, 2.2, 1.1]} />
          <meshStandardMaterial map={stoneTex} color="#E8DCC7" roughness={0.68} />
        </mesh>
        {/* Arched Wooden Doors */}
        <mesh position={[0, 1.75, 3.4]} castShadow>
          <boxGeometry args={[2.1, 3.1, 0.25]} />
          <meshStandardMaterial
            color="#5A3F28"
            roughness={0.55}
            emissive={zoneHighlight('entrance')}
            emissiveIntensity={zoneEmissiveIntensity('entrance')}
          />
        </mesh>
      </group>

      {/* Women's Prayer Wing (West Side) */}
      <group
        position={[-4.0, 0.2, 1.4]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectZone('women');
        }}
      >
        <mesh position={[0, 1.4, -1.6]} castShadow receiveShadow>
          <boxGeometry args={[2.6, 2.8, 0.18]} />
          <meshStandardMaterial
            color="#8D6E48"
            roughness={0.65}
            transparent
            opacity={0.75}
            emissive={zoneHighlight('women')}
            emissiveIntensity={zoneEmissiveIntensity('women')}
          />
        </mesh>
        <mesh position={[0, 0.06, 0]} receiveShadow>
          <boxGeometry args={[2.6, 0.1, 2.6]} />
          <meshStandardMaterial color={carpetRestored ? '#2D5D4B' : '#857363'} roughness={0.9} />
        </mesh>
      </group>

      {/* Ablution Wing (Wudu - East Side) */}
      <group
        position={[6.9, 0.15, 2.2]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectZone('wudu');
        }}
      >
        <mesh position={[0, 0.08, 0]} receiveShadow>
          <boxGeometry args={[2.6, 0.16, 4.4]} />
          <meshStandardMaterial
            color={wuduRestored ? '#DCE7E2' : '#C8BEB0'}
            roughness={wuduRestored ? 0.35 : 0.85}
            emissive={zoneHighlight('wudu')}
            emissiveIntensity={zoneEmissiveIntensity('wudu')}
          />
        </mesh>
        {[-1.3, 0, 1.3].map((zOff) => (
          <mesh key={zOff} position={[0.45, 0.65, zOff]} castShadow>
            <boxGeometry args={[0.75, 0.8, 0.85]} />
            <meshStandardMaterial color={wuduRestored ? '#FFFCF5' : '#BEB5A7'} roughness={0.35} />
          </mesh>
        ))}
      </group>

      {/* Chilled Water Station */}
      <group
        position={[4.8, 0.25, 5.9]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectZone('water');
        }}
      >
        <mesh position={[0, 0.9, 0]} castShadow>
          <boxGeometry args={[1.3, 1.5, 0.65]} />
          <meshStandardMaterial
            color={waterRestored ? '#DCE9E3' : '#B5ADA1'}
            metalness={0.35}
            roughness={0.3}
            emissive={zoneHighlight('water')}
            emissiveIntensity={zoneEmissiveIntensity('water')}
          />
        </mesh>
        <mesh position={[0, 1.1, 0.34]}>
          <boxGeometry args={[0.9, 0.25, 0.05]} />
          <meshStandardMaterial color={waterRestored ? '#234E3F' : '#8A8375'} />
        </mesh>
      </group>

      {/* Split AC Units (Wall-mounted interior) */}
      <group
        onClick={(e) => {
          e.stopPropagation();
          onSelectZone('ac');
        }}
      >
        {[-3.4, -0.4].map((zPos) => (
          <group key={zPos} position={[5.22, 3.15, zPos]}>
            <mesh castShadow>
              <boxGeometry args={[0.36, 0.55, 1.7]} />
              <meshStandardMaterial
                color={acRestored ? '#FFFCF5' : '#CFC7B7'}
                roughness={0.28}
                emissive={zoneHighlight('ac')}
                emissiveIntensity={zoneEmissiveIntensity('ac')}
              />
            </mesh>
            <mesh position={[-0.19, 0.1, 0.6]}>
              <sphereGeometry args={[0.055, 8, 8]} />
              <meshStandardMaterial
                color={acRestored ? '#246A4D' : '#B44338'}
                emissive={acRestored ? '#246A4D' : '#B44338'}
                emissiveIntensity={1.4}
              />
            </mesh>
          </group>
        ))}
      </group>

      {/* Acoustic Speakers */}
      <group
        onClick={(e) => {
          e.stopPropagation();
          onSelectZone('speaker');
        }}
      >
        {[-3.2, 3.2].map((xPos) => (
          <mesh key={xPos} position={[xPos, 2.95, -5.75]} castShadow>
            <boxGeometry args={[0.35, 0.85, 0.3]} />
            <meshStandardMaterial
              color={speakerRestored ? '#26221C' : '#696256'}
              roughness={0.45}
              emissive={zoneHighlight('speaker')}
              emissiveIntensity={zoneEmissiveIntensity('speaker')}
            />
          </mesh>
        ))}
      </group>

      {/* Mushaf Bookshelves */}
      <group
        position={[-5.05, 0.25, -3.0]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectZone('books');
        }}
      >
        <mesh position={[0, 1.0, 0]} castShadow>
          <boxGeometry args={[0.55, 1.9, 2.8]} />
          <meshStandardMaterial
            color="#7B5939"
            roughness={0.62}
            emissive={zoneHighlight('books')}
            emissiveIntensity={zoneEmissiveIntensity('books')}
          />
        </mesh>
        {/* Mushaf rows appear lush gold/emerald when restored */}
        {[0.55, 1.05, 1.55].map((yPos) => (
          <mesh key={yPos} position={[0.18, yPos, 0]}>
            <boxGeometry args={[0.25, 0.28, booksRestored ? 2.4 : 0.8]} />
            <meshStandardMaterial color={booksRestored ? '#234E3F' : '#8A8375'} />
          </mesh>
        ))}
      </group>

      {/* Central Brass Chandelier & Interior Lighting */}
      <group
        position={[0, 4.1, -1.6]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectZone('lights');
        }}
      >
        <mesh>
          <torusGeometry args={[1.35, 0.08, 12, 32]} />
          <meshStandardMaterial
            color="#C2A26B"
            metalness={0.75}
            roughness={0.25}
            emissive="#FFCF7B"
            emissiveIntensity={lightsRestored ? (lighting === 'night' ? 1.2 : 0.45) : 0.05}
          />
        </mesh>
        <pointLight
          position={[0, -0.4, 0]}
          color="#FFD89B"
          intensity={warmLampIntensity * 6}
          distance={14}
          decay={2}
        />
      </group>

      {/* Minaret (South-West Corner) */}
      <group
        position={[-6.8, 0.2, 4.2]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectZone('minaret');
        }}
      >
        <mesh position={[0, 3.0, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.65, 6.0, 1.65]} />
          <meshStandardMaterial map={stoneTex} color="#F2ECE0" roughness={0.72} />
        </mesh>
        <mesh position={[0, 6.25, 0]} castShadow>
          <cylinderGeometry args={[1.15, 1.15, 0.5, 8]} />
          <meshStandardMaterial color="#C2A26B" roughness={0.45} metalness={0.35} />
        </mesh>
        <mesh position={[0, 8.6, 0]} castShadow>
          <cylinderGeometry args={[0.62, 0.85, 4.3, 8]} />
          <meshStandardMaterial map={stoneTex} color="#F7F2E7" roughness={0.68} />
        </mesh>
        {/* Lantern */}
        <mesh position={[0, 11.2, 0]}>
          <sphereGeometry args={[0.55, 16, 12]} />
          <meshStandardMaterial
            color="#C2A26B"
            metalness={0.7}
            roughness={0.25}
            emissive="#FFB95A"
            emissiveIntensity={lighting === 'night' ? 1.15 : 0.2}
          />
        </mesh>
        <mesh position={[0, 12.1, 0]}>
          <cylinderGeometry args={[0.04, 0.06, 1.1, 8]} />
          <meshStandardMaterial color="#C2A26B" metalness={0.8} roughness={0.2} />
        </mesh>
      </group>

      {/* Roof + Najdi Parapet Merlons + Central Fluted Dome (Lifts gracefully in Cutaway Mode) */}
      <group ref={roofGroupRef}>
        <mesh position={[0, 5.05, -1.5]} castShadow receiveShadow>
          <boxGeometry args={[12.2, 0.4, 10.2]} />
          <meshStandardMaterial map={stoneTex} color="#EDE4D4" roughness={0.76} />
        </mesh>
        {/* Najdi Parapet Trim */}
        {[-5.2, -3.5, -1.8, 0, 1.8, 3.5, 5.2].map((x) => (
          <mesh key={`merlon-${x}`} position={[x, 5.42, 3.4]} castShadow>
            <boxGeometry args={[0.68, 0.36, 0.25]} />
            <meshStandardMaterial color="#DFD2BC" roughness={0.72} />
          </mesh>
        ))}
        {/* Secondary Corner Accent Turret */}
        <mesh position={[5.6, 5.75, 3.1]} castShadow>
          <cylinderGeometry args={[0.42, 0.48, 1.2, 8]} />
          <meshStandardMaterial color="#E6DAC4" roughness={0.68} />
        </mesh>
        <mesh position={[5.6, 6.55, 3.1]} castShadow>
          <coneGeometry args={[0.45, 0.55, 8]} />
          <meshStandardMaterial color="#C2A26B" metalness={0.75} roughness={0.25} />
        </mesh>
        {/* Dome Drum */}
        <mesh
          position={[0, 5.65, -1.5]}
          castShadow
          onClick={(e) => {
            e.stopPropagation();
            onSelectZone('dome');
          }}
        >
          <cylinderGeometry args={[3.25, 3.35, 0.9, 24]} />
          <meshStandardMaterial map={stoneTex} color="#E6DAC4" roughness={0.68} />
        </mesh>
        {/* Fluted Dome Hemisphere */}
        <mesh
          position={[0, 6.05, -1.5]}
          castShadow
          onClick={(e) => {
            e.stopPropagation();
            onSelectZone('dome');
          }}
        >
          <sphereGeometry args={[3.05, 28, 18, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial
            color={domeRestored ? '#FFFCF5' : '#D9CFC0'}
            roughness={0.42}
            metalness={0.12}
            emissive={zoneHighlight('dome')}
            emissiveIntensity={zoneEmissiveIntensity('dome')}
          />
        </mesh>
        {/* Bronze Crescent Finial */}
        <mesh position={[0, 9.45, -1.5]}>
          <cylinderGeometry args={[0.05, 0.08, 0.9, 8]} />
          <meshStandardMaterial color="#C2A26B" metalness={0.85} roughness={0.2} />
        </mesh>
        <mesh position={[0, 10.05, -1.5]} rotation={[0, 0, 0.35]}>
          <torusGeometry args={[0.28, 0.06, 10, 24, Math.PI * 1.4]} />
          <meshStandardMaterial color="#C2A26B" metalness={0.88} roughness={0.18} />
        </mesh>
      </group>

      {/* Interactive 3D Needs Map Hotspot Pins */}
      {clickableHotspots.map((zone) => {
        const spec = MOSQUE_ZONE_SPECS[zone];
        const info = zoneStatusMap.get(zone);
        const isSelected = selectedZone === zone;
        const badgeColor =
          info?.priority === 'critical'
            ? '#B44338'
            : info?.priority === 'high'
              ? '#C2A26B'
              : info?.openCount
                ? '#3A6B58'
                : '#234E3F';

        return (
          <Html
            key={zone}
            position={[spec.anchor[0], spec.anchor[1] + 0.55, spec.anchor[2]]}
            center
            zIndexRange={[20, 0]}
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelectZone(zone);
              }}
              className={`group flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold shadow-md transition-transform hover:scale-105 cursor-pointer whitespace-nowrap ${
                isSelected
                  ? 'border-[#FFFCF5] bg-[#C2A26B] text-[#1A1611] scale-110'
                  : 'border-white/55 text-[#FFFCF5]'
              }`}
              style={!isSelected ? { backgroundColor: badgeColor } : undefined}
            >
              <span>{ZONE_LABELS[zone]}</span>
              {info && info.openCount > 0 && (
                <span className="rounded-full bg-black/25 px-1 text-[9px]">
                  {info.openCount}
                </span>
              )}
            </button>
          </Html>
        );
      })}

      <OrbitControls
        ref={controlsRef}
        enableDamping
        dampingFactor={0.07}
        minDistance={5}
        maxDistance={34}
        maxPolarAngle={Math.PI / 2 - 0.05}
      />
    </>
  );
}

export function SaudiMosque3D(props: SaudiMosque3DProps) {
  const [webglReady] = useState(() => isWebGLAvailable());
  const use2D = props.quality === '2d' || !webglReady;

  if (use2D) {
    return (
      <div className={`w-full ${props.heightClass ?? 'h-[440px]'}`}>
        <MosqueBlueprint2D
          needs={props.needs}
          selectedZone={props.selectedZone}
          onSelectZone={props.onSelectZone}
          lighting={props.lighting}
          interiorMode={props.interiorMode}
          visualState={props.visualState}
        />
      </div>
    );
  }

  const dprRange: [number, number] =
    props.quality === 'low' ? [1, 1] : props.quality === 'balanced' ? [1, 1.5] : [1, 2];

  return (
    <div
      className={`relative w-full overflow-hidden rounded-3xl border border-[var(--ammar-border)] bg-[#151E1A] ${
        props.heightClass ?? 'h-[440px]'
      }`}
    >
      <Canvas
        shadows={props.quality !== 'low'}
        dpr={dprRange}
        camera={{ position: [17.5, 12.2, 20.5], fov: 42, near: 0.2, far: 120 }}
        gl={{ antialias: props.quality !== 'low', powerPreference: 'high-performance' }}
      >
        <MosqueSceneContent {...props} />
      </Canvas>
      <div className="pointer-events-none absolute bottom-3 right-3 rounded-full bg-black/50 px-3 py-1 text-[11px] font-medium text-[#FFFCF5] backdrop-blur-md">
        نموذج معماري تمثيلي: {props.mosqueName} · اسحب للتدوير أو اضغط على أي جزء
      </div>
    </div>
  );
}
