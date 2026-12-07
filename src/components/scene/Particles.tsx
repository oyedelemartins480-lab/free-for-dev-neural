'use client';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { live, useStore } from '../../lib/store';
import { dustFrag, dustVert } from './shaders';

/** Ambient synaptic dust — drifts, twinkles, and parts gently around the pointer. */
export function Particles() {
  const lowPower = useStore((s) => s.lowPower);
  const theme = useStore((s) => s.theme);
  const group = useRef<THREE.Group>(null!);
  const { gl } = useThree();

  const geo = useMemo(() => {
    const n = lowPower ? 900 : 2600;
    const p = new Float32Array(n * 3); const size = new Float32Array(n); const seed = new Float32Array(n);
    let s = 7;
    const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < n; i++) {
      const u = r() * 2 - 1; const th = r() * Math.PI * 2; const rad = 95 + Math.pow(r(), 0.7) * 320;
      const q = Math.sqrt(1 - u * u);
      p[i * 3] = Math.cos(th) * q * rad * 1.2; p[i * 3 + 1] = u * rad * 0.8; p[i * 3 + 2] = Math.sin(th) * q * rad;
      size[i] = 1 + Math.pow(r(), 3) * 2.6; seed[i] = r();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    return g;
  }, [lowPower]);

  const mat = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: dustVert, fragmentShader: dustFrag, transparent: true, depthWrite: false,
    uniforms: { uTime: { value: 0 }, uMouse: { value: new THREE.Vector2(9, 9) }, uPx: { value: 1 }, uColor: { value: new THREE.Color('#BFD7FF') }, uOpacity: { value: 0.75 } },
  }), []);

  useEffect(() => {
    const dark = theme === 'dark';
    mat.uniforms.uColor.value.set(dark ? '#BFD7FF' : '#3B4A6B');
    mat.uniforms.uOpacity.value = dark ? 0.75 : 0.32;
    mat.blending = dark ? THREE.AdditiveBlending : THREE.NormalBlending; mat.needsUpdate = true;
  }, [theme, mat]);
  useEffect(() => () => { geo.dispose(); }, [geo]);
  useEffect(() => () => { mat.dispose(); }, [mat]);

  useFrame((state, dt) => {
    const ptr = live.pointer;
    mat.uniforms.uTime.value = state.clock.elapsedTime;
    mat.uniforms.uPx.value = gl.getPixelRatio();
    const m = mat.uniforms.uMouse.value as THREE.Vector2;
    const tx = ptr.inside ? ptr.nx : 9; const ty = ptr.inside ? ptr.ny : 9;
    m.x += (tx - m.x) * Math.min(1, dt * 6); m.y += (ty - m.y) * Math.min(1, dt * 6);
    // slow drift + a whisper of parallax
    const g = group.current;
    g.rotation.y += dt * 0.008;
    g.rotation.x += ((ptr.inside ? ptr.ny * 0.05 : 0) - g.rotation.x) * Math.min(1, dt * 1.5);
    g.rotation.z += ((ptr.inside ? -ptr.nx * 0.03 : 0) - g.rotation.z) * Math.min(1, dt * 1.5);
  });

  return (
    <group ref={group}>
      <points geometry={geo} material={mat} frustumCulled={false} raycast={() => null} renderOrder={0} />
    </group>
  );
}
