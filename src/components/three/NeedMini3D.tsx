import { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { QualityTier } from '@/db/schema';
import { isWebGLAvailable } from './mosqueZones';
import { CategoryIcon } from '../ui/CategoryIcons';

function MiniMesh({ category }: { category: string }) {
  const groupRef = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.55;
    }
  });

  const norm = useMemo(() => category.trim(), [category]);

  return (
    <group ref={groupRef}>
      {norm === 'مكيفات' && (
        <group>
          <mesh castShadow>
            <boxGeometry args={[2.2, 0.72, 0.58]} />
            <meshStandardMaterial color="#FFFCF5" roughness={0.26} />
          </mesh>
          <mesh position={[0, -0.22, 0.3]}>
            <boxGeometry args={[1.9, 0.14, 0.04]} />
            <meshStandardMaterial color="#234E3F" />
          </mesh>
          <mesh position={[0.8, 0.15, 0.3]}>
            <sphereGeometry args={[0.05, 8, 8]} />
            <meshStandardMaterial color="#246A4D" emissive="#246A4D" emissiveIntensity={1.5} />
          </mesh>
        </group>
      )}

      {(norm === 'مصاحف وكتب' || norm === 'أخرى') && (
        <group rotation={[0.25, 0, 0]}>
          {/* Carved wooden Rehal stand */}
          <mesh position={[0, -0.28, 0]} rotation={[0, 0, 0.45]}>
            <boxGeometry args={[1.2, 0.08, 0.9]} />
            <meshStandardMaterial color="#8B6843" roughness={0.6} />
          </mesh>
          <mesh position={[0, -0.28, 0]} rotation={[0, 0, -0.45]}>
            <boxGeometry args={[1.2, 0.08, 0.9]} />
            <meshStandardMaterial color="#8B6843" roughness={0.6} />
          </mesh>
          {/* Open Mushaf */}
          <mesh position={[-0.36, 0.12, 0]} rotation={[0, 0, 0.24]}>
            <boxGeometry args={[0.72, 0.08, 0.95]} />
            <meshStandardMaterial color="#FFFCF5" roughness={0.7} />
          </mesh>
          <mesh position={[0.36, 0.12, 0]} rotation={[0, 0, -0.24]}>
            <boxGeometry args={[0.72, 0.08, 0.95]} />
            <meshStandardMaterial color="#FFFCF5" roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.02, 0]}>
            <boxGeometry args={[1.52, 0.04, 1.02]} />
            <meshStandardMaterial color="#234E3F" roughness={0.4} />
          </mesh>
        </group>
      )}

      {(norm === 'سجاد' || norm === 'فرش') && (
        <group rotation={[0.2, 0.4, 0.15]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.38, 0.38, 2.0, 24]} />
            <meshStandardMaterial color="#234E3F" roughness={0.85} />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 2]} position={[0, 0, 0]}>
            <cylinderGeometry args={[0.39, 0.39, 0.12, 24]} />
            <meshStandardMaterial color="#C2A26B" roughness={0.4} metalness={0.3} />
          </mesh>
        </group>
      )}

      {(norm === 'مياه' || norm === 'سباكة' || norm === 'نظافة') && (
        <group>
          <mesh position={[0, -0.1, 0]}>
            <boxGeometry args={[0.92, 1.45, 0.85]} />
            <meshStandardMaterial color="#F2EFE8" roughness={0.28} metalness={0.2} />
          </mesh>
          <mesh position={[0, 0.85, 0]}>
            <cylinderGeometry args={[0.35, 0.35, 0.72, 16]} />
            <meshStandardMaterial color="#3A6B58" transparent opacity={0.75} roughness={0.15} />
          </mesh>
          <mesh position={[0, 0.18, 0.45]}>
            <boxGeometry args={[0.55, 0.25, 0.08]} />
            <meshStandardMaterial color="#234E3F" />
          </mesh>
        </group>
      )}

      {(norm === 'صوتيات' || norm === 'كهرباء') && (
        <group>
          <mesh>
            <boxGeometry args={[0.78, 1.45, 0.62]} />
            <meshStandardMaterial color="#26221C" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.28, 0.33]}>
            <cylinderGeometry args={[0.22, 0.22, 0.05, 20]} />
            <meshStandardMaterial color="#C2A26B" metalness={0.7} roughness={0.25} />
          </mesh>
          <mesh position={[0, -0.28, 0.33]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.26, 0.26, 0.06, 20]} />
            <meshStandardMaterial color="#3A6B58" />
          </mesh>
        </group>
      )}

      {!['مكيفات', 'مصاحف وكتب', 'أخرى', 'سجاد', 'فرش', 'مياه', 'سباكة', 'نظافة', 'صوتيات', 'كهرباء'].includes(
        norm,
      ) && (
        <group>
          {/* Brass Mabkhara / Lantern */}
          <mesh position={[0, -0.3, 0]}>
            <cylinderGeometry args={[0.28, 0.42, 0.65, 8]} />
            <meshStandardMaterial color="#C2A26B" metalness={0.8} roughness={0.22} />
          </mesh>
          <mesh position={[0, 0.25, 0]}>
            <cylinderGeometry args={[0.48, 0.22, 0.52, 8]} />
            <meshStandardMaterial color="#234E3F" metalness={0.35} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.65, 0]}>
            <sphereGeometry args={[0.16, 12, 12]} />
            <meshStandardMaterial color="#E5CFA9" emissive="#FFCF7B" emissiveIntensity={0.6} />
          </mesh>
        </group>
      )}
    </group>
  );
}

export function NeedMini3D({
  category,
  quality = 'auto',
}: {
  category: string;
  quality?: QualityTier;
}) {
  const [webglReady] = useState(() => isWebGLAvailable());
  if (quality === '2d' || !webglReady) {
    return (
      <div className="flex h-44 w-full flex-col items-center justify-center rounded-2xl border border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] text-[var(--ammar-primary)]">
        <CategoryIcon category={category} className="h-12 w-12" />
        <span className="mt-2 text-xs font-semibold text-[var(--ammar-ink-muted)]">{category}</span>
      </div>
    );
  }

  return (
    <div className="relative h-48 w-full overflow-hidden rounded-2xl border border-[var(--ammar-border)] bg-gradient-to-b from-[#1A2621] to-[#121916]">
      <Canvas camera={{ position: [0, 0.8, 3.2], fov: 38 }} dpr={[1, 1.5]}>
        <ambientLight intensity={0.8} />
        <directionalLight position={[4, 5, 4]} intensity={1.5} color="#FFF3DF" />
        <pointLight position={[-3, -2, 3]} intensity={0.6} color="#C2A26B" />
        <MiniMesh category={category} />
        <OrbitControls enableZoom={false} enablePan={false} />
      </Canvas>
      <span className="pointer-events-none absolute bottom-2 right-2 rounded-full bg-black/45 px-2.5 py-0.5 text-[10px] text-[#E5CFA9]">
        معاينة ثلاثية الأبعاد · اسحب للتدوير
      </span>
    </div>
  );
}
