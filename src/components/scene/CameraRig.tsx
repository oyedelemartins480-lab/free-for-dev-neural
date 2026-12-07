'use client';
import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { CameraControls } from '@react-three/drei';
import * as THREE from 'three';
import { graph } from '../../lib/graph';
import { live, useStore } from '../../lib/store';

/** Pull back on portrait screens so the whole brain fits the width. */
const overviewEye = (aspect: number) => {
  const d = THREE.MathUtils.clamp(108 / (Math.tan(THREE.MathUtils.degToRad(25)) * aspect), 205, 480);
  return new THREE.Vector3(0, d * 0.146, d);
};
const PANEL_W = 420;

/** Smooth dolly/orbit between the overview and a focused cluster, plus Explore auto-orbit. */
export function CameraRig() {
  const ref = useRef<CameraControls>(null!);
  const focus = useStore((s) => s.focus);
  const selected = useStore((s) => s.selected);
  const resetTick = useStore((s) => s.resetTick);
  const { size, camera } = useThree();
  const busy = useRef({ user: false, transition: false, idleAt: 0 });

  // start far away so the awakening includes a gentle dolly-in
  useEffect(() => {
    const c = ref.current; if (!c) return;
    const e = overviewEye(window.innerWidth / window.innerHeight);
    c.setLookAt(0, e.y * 2, e.z * 1.6, 0, 0, 0, false);
    c.setLookAt(e.x, e.y, e.z, 0, 0, 0, true);
  }, []);

  useEffect(() => {
    const c = ref.current; if (!c) return;
    const cam = camera as THREE.PerspectiveCamera;
    const panelOpen = selected !== null;
    const mobile = size.width < 720;
    if (focus === null) {
      const e = overviewEye(size.width / size.height);
      c.setLookAt(e.x, e.y, e.z, 0, 0, 0, true);
      c.setFocalOffset(0, 0, 0, true);
      return;
    }
    const cat = graph.categories[focus];
    const p = new THREE.Vector3(...cat.pos);
    const out = p.clone().normalize();
    const dist = cat.cluster * (mobile ? 3.6 : 2.9) + 16;
    const eye = p.clone().addScaledVector(out, dist).add(new THREE.Vector3(0, dist * 0.16, 0));
    c.setLookAt(eye.x, eye.y, eye.z, p.x, p.y, p.z, true);
    // keep the cluster visible beside the side panel / above the bottom sheet
    const worldPerPx = (2 * dist * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2)) / size.height;
    if (panelOpen && !mobile) c.setFocalOffset((PANEL_W / 2) * worldPerPx, 0, 0, true);
    else if (panelOpen && mobile) c.setFocalOffset(0, -(size.height * 0.24) * worldPerPx, 0, true);
    else c.setFocalOffset(0, 0, 0, true);
  }, [focus, selected !== null, resetTick, size.width, size.height, camera]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const c = ref.current; if (!c) return;
    const b = busy.current;
    const start = () => { b.user = true; useStore.getState().markInteracted(); };
    const end = () => { b.user = false; b.idleAt = performance.now(); };
    const ts = () => { b.transition = true; };
    const rest = () => { b.transition = false; };
    c.addEventListener('controlstart', start); c.addEventListener('controlend', end);
    c.addEventListener('transitionstart', ts); c.addEventListener('rest', rest); c.addEventListener('sleep', rest);
    return () => {
      c.removeEventListener('controlstart', start); c.removeEventListener('controlend', end);
      c.removeEventListener('transitionstart', ts); c.removeEventListener('rest', rest); c.removeEventListener('sleep', rest);
    };
  }, []);

  useFrame((_, dt) => {
    const c = ref.current; if (!c) return;
    const st = useStore.getState(); const b = busy.current;
    const idle = performance.now() - b.idleAt > 3500;
    if (st.explore && !b.user && !b.transition && idle && live.awake > 0.98 && st.selected === null) {
      c.rotate(dt * (st.focus === null ? 0.055 : 0.04), 0, false);
    }
  });

  return (
    <CameraControls
      ref={ref}
      makeDefault
      minDistance={5}
      maxDistance={620}
      smoothTime={0.75}
      draggingSmoothTime={0.16}
      dollySpeed={0.6}
      truckSpeed={1.4}
      dollyToCursor
    />
  );
}
