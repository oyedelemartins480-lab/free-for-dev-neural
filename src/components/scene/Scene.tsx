'use client';
import { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { live, useStore } from '../../lib/store';
import { Network } from './Network';
import { Particles } from './Particles';
import { CameraRig } from './CameraRig';
import { LabelProjector } from './Labels';

function Awakener({ onReady }: { onReady: () => void }) {
  const p = useRef(0);
  const told = useRef(false);
  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  useFrame((_, dt) => {
    if (!told.current) { told.current = true; onReady(); }
    if (p.current >= 1) return;
    p.current = reduced ? 1 : Math.min(1, p.current + Math.min(dt, 0.05) / 3.2);
    live.awake = 1 - Math.pow(1 - p.current, 3);
  });
  return null;
}

export default function Scene({ onReady }: { onReady: () => void }) {
  const lowPower = useStore((s) => s.lowPower);
  const down = useRef({ x: 0, y: 0 });
  return (
    <Canvas
      className="scene"
      dpr={lowPower ? [1, 1.5] : [1, 2]}
      camera={{ fov: 50, near: 0.5, far: 2400, position: [0, 60, 330] }}
      gl={{ antialias: !lowPower, alpha: true, powerPreference: 'high-performance' }}
      onPointerDown={(e) => { down.current = { x: e.clientX, y: e.clientY }; }}
      onPointerMissed={(e) => {
        if (Math.hypot(e.clientX - down.current.x, e.clientY - down.current.y) > 6) return;
        const st = useStore.getState();
        if (st.selected !== null) st.select(null);
      }}
      aria-hidden
    >
      <Awakener onReady={onReady} />
      <Particles />
      <Network />
      <CameraRig />
      <LabelProjector />
    </Canvas>
  );
}
