'use client';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { graph, lobeColor } from '../../lib/graph';
import { live, useStore } from '../../lib/store';
import { edgeFrag, edgeVert, haloFrag, haloVert, nodeFrag, nodeVert, shellFrag } from './shaders';

const C = graph.categories;
const S = graph.services;
const NC = C.length;
const NS = S.length;
const LEAF_R = 0.55;

/* Per-frame animated state, shared with the label projector */
export const anim = {
  catA: new Float32Array(NC), catS: new Float32Array(NC),
  leafA: new Float32Array(NS), leafS: new Float32Array(NS),
};

const smooth = (e0: number, e1: number, x: number) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
const backOut = (t: number) => { const c = 1.6; return t <= 0 ? 0 : t >= 1 ? 1 : 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
export const revealOf = (cat: number) => Math.min(1, Math.max(0, (live.awake * 1.9 - C[cat].delay) * 1.5));

function colorBuffer(theme: 'dark' | 'light', n: number, lobeAt: (i: number) => number, out?: Float32Array) {
  const arr = out ?? new Float32Array(n * 3);
  const col = new THREE.Color();
  for (let i = 0; i < n; i++) { col.set(lobeColor(lobeAt(i), theme)); arr[i * 3] = col.r; arr[i * 3 + 1] = col.g; arr[i * 3 + 2] = col.b; }
  return arr;
}

/* ------------------------------------------------------------------ */
/*  Edges (category ↔ category curves, category → leaf, leaf chains)   */
/* ------------------------------------------------------------------ */
type EdgeMeta = { kind: 0 | 1 | 2; a: number; b: number; v0: number; v1: number };
function buildEdges() {
  const pos: number[] = []; const t: number[] = []; const ph: number[] = []; const dl: number[] = []; const lobeIdx: number[] = [];
  const metas: EdgeMeta[] = [];
  const SEG = 14;
  const rnd = (k: number) => (Math.sin(k * 12.9898) * 43758.5453) % 1;
  // curved category edges, bowed toward the core like axons
  graph.catEdges.forEach(([a, b], k) => {
    const A = new THREE.Vector3(...C[a].pos); const B = new THREE.Vector3(...C[b].pos);
    const M = A.clone().add(B).multiplyScalar(0.5).multiplyScalar(0.78);
    const v0 = pos.length / 3; const phase = Math.abs(rnd(k + 1));
    for (let s = 0; s < SEG; s++) {
      for (const u of [s / SEG, (s + 1) / SEG]) {
        const p = new THREE.Vector3().copy(A).multiplyScalar((1 - u) * (1 - u)).addScaledVector(M, 2 * (1 - u) * u).addScaledVector(B, u * u);
        pos.push(p.x, p.y, p.z); t.push(u); ph.push(phase); dl.push(Math.min(C[a].delay, C[b].delay)); lobeIdx.push(u < 0.5 ? C[a].lobe : C[b].lobe);
      }
    }
    metas.push({ kind: 0, a, b, v0, v1: pos.length / 3 });
  });
  // category → leaf dendrites
  S.forEach((s, k) => {
    const c = C[s.cat]; const v0 = pos.length / 3; const phase = Math.abs(rnd(k + 999));
    pos.push(...c.pos, ...s.pos); t.push(0, 1); ph.push(phase, phase); dl.push(c.delay + 0.35, c.delay + 0.35); lobeIdx.push(c.lobe, c.lobe);
    metas.push({ kind: 1, a: s.cat, b: s.i, v0, v1: v0 + 2 });
  });
  // leaf ↔ neighbouring leaf (spiral order ≈ spatial neighbours) for a web-like mesh
  S.forEach((s, k) => {
    const c = C[s.cat];
    if (s.local === c.count - 1 || c.count < 3) return;
    const n = S[s.i + 1]; const v0 = pos.length / 3; const phase = Math.abs(rnd(k + 4242));
    pos.push(...s.pos, ...n.pos); t.push(0, 1); ph.push(phase, phase); dl.push(c.delay + 0.5, c.delay + 0.5); lobeIdx.push(c.lobe, c.lobe);
    metas.push({ kind: 2, a: s.i, b: n.i, v0, v1: v0 + 2 });
  });
  return { pos: new Float32Array(pos), t: new Float32Array(t), ph: new Float32Array(ph), dl: new Float32Array(dl), lobeIdx, metas };
}

/* ------------------------------------------------------------------ */
export function Network() {
  const theme = useStore((s) => s.theme);
  const lowPower = useStore((s) => s.lowPower);
  const { size, camera, gl } = useThree();
  const light = theme === 'light' ? 1 : 0;

  const catMesh = useRef<THREE.InstancedMesh>(null!);
  const shellMesh = useRef<THREE.InstancedMesh>(null!);
  const leafMesh = useRef<THREE.InstancedMesh>(null!);

  /* geometries */
  const geo = useMemo(() => {
    const core = new THREE.IcosahedronGeometry(1, lowPower ? 3 : 4);
    const shell = new THREE.IcosahedronGeometry(1, 1);
    const leaf = new THREE.IcosahedronGeometry(LEAF_R, lowPower ? 1 : 2);
    const catColor = new THREE.InstancedBufferAttribute(colorBuffer(theme, NC, (i) => C[i].lobe), 3);
    const catAlpha = new THREE.InstancedBufferAttribute(new Float32Array(NC), 1);
    const shellColor = new THREE.InstancedBufferAttribute(colorBuffer(theme, NC, (i) => C[i].lobe), 3);
    const shellAlpha = new THREE.InstancedBufferAttribute(new Float32Array(NC), 1);
    const leafColor = new THREE.InstancedBufferAttribute(colorBuffer(theme, NS, (i) => C[S[i].cat].lobe), 3);
    const leafAlpha = new THREE.InstancedBufferAttribute(new Float32Array(NS), 1);
    [catAlpha, shellAlpha, leafAlpha].forEach((a) => a.setUsage(THREE.DynamicDrawUsage));
    core.setAttribute('aColor', catColor); core.setAttribute('aAlpha', catAlpha);
    shell.setAttribute('aColor', shellColor); shell.setAttribute('aAlpha', shellAlpha);
    leaf.setAttribute('aColor', leafColor); leaf.setAttribute('aAlpha', leafAlpha);

    // halos: one Points cloud for every node
    const halo = new THREE.BufferGeometry();
    const hp = new Float32Array((NC + NS) * 3); const hs = new Float32Array(NC + NS);
    C.forEach((c, i) => { hp.set(c.pos, i * 3); hs[i] = c.radius * 9; });
    S.forEach((s, i) => { hp.set(s.pos, (NC + i) * 3); hs[NC + i] = LEAF_R * 7.5; });
    halo.setAttribute('position', new THREE.BufferAttribute(hp, 3));
    halo.setAttribute('aSize', new THREE.BufferAttribute(hs, 1));
    halo.setAttribute('aColor', new THREE.BufferAttribute(colorBuffer(theme, NC + NS, (i) => (i < NC ? C[i].lobe : C[S[i - NC].cat].lobe)), 3));
    const haloAlpha = new THREE.BufferAttribute(new Float32Array(NC + NS), 1); haloAlpha.setUsage(THREE.DynamicDrawUsage);
    halo.setAttribute('aAlpha', haloAlpha);

    // edges
    const e = buildEdges();
    const edges = new THREE.BufferGeometry();
    edges.setAttribute('position', new THREE.BufferAttribute(e.pos, 3));
    edges.setAttribute('aT', new THREE.BufferAttribute(e.t, 1));
    edges.setAttribute('aPhase', new THREE.BufferAttribute(e.ph, 1));
    edges.setAttribute('aDelay', new THREE.BufferAttribute(e.dl, 1));
    edges.setAttribute('aColor', new THREE.BufferAttribute(colorBuffer(theme, e.lobeIdx.length, (i) => e.lobeIdx[i]), 3));
    const edgeAlpha = new THREE.BufferAttribute(new Float32Array(e.lobeIdx.length), 1); edgeAlpha.setUsage(THREE.DynamicDrawUsage);
    edges.setAttribute('aAlpha', edgeAlpha);
    edges.computeBoundingSphere();
    return { core, shell, leaf, halo, edges, metas: e.metas, lobeIdx: e.lobeIdx };
    // theme colours are refreshed in an effect, not by rebuilding
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lowPower]);

  useEffect(() => () => { Object.values(geo).forEach((g) => (g as THREE.BufferGeometry).dispose?.()); }, [geo]);

  /* materials */
  const mats = useMemo(() => {
    const uLight = { value: 0 };
    const common = { transparent: true, depthWrite: false };
    const core = new THREE.ShaderMaterial({ ...common, vertexShader: nodeVert, fragmentShader: nodeFrag, uniforms: { uLight } });
    const shell = new THREE.ShaderMaterial({ ...common, vertexShader: nodeVert, fragmentShader: shellFrag, uniforms: { uLight }, wireframe: true });
    const leaf = new THREE.ShaderMaterial({ ...common, vertexShader: nodeVert, fragmentShader: nodeFrag, uniforms: { uLight } });
    const halo = new THREE.ShaderMaterial({ ...common, vertexShader: haloVert, fragmentShader: haloFrag, uniforms: { uLight, uScale: { value: 400 } } });
    const edge = new THREE.ShaderMaterial({
      ...common, vertexShader: edgeVert, fragmentShader: edgeFrag,
      uniforms: { uLight, uTime: { value: 0 }, uAwake: { value: 0 }, uMotion: { value: 1 } },
    });
    return { uLight, core, shell, leaf, halo, edge };
  }, []);
  useEffect(() => () => { Object.values(mats).forEach((m) => (m as THREE.Material).dispose?.()); }, [mats]);

  /* theme: recolour buffers + switch blending (additive glows on dark, ink on light) */
  useEffect(() => {
    mats.uLight.value = light;
    const blend = light ? THREE.NormalBlending : THREE.AdditiveBlending;
    [mats.core, mats.shell, mats.leaf, mats.halo, mats.edge].forEach((m) => { m.blending = blend; m.needsUpdate = true; });
    const re = (g: THREE.BufferGeometry, n: number, lobeAt: (i: number) => number) => {
      const a = g.getAttribute('aColor') as THREE.BufferAttribute;
      colorBuffer(theme, n, lobeAt, a.array as Float32Array); a.needsUpdate = true;
    };
    re(geo.core, NC, (i) => C[i].lobe); re(geo.shell, NC, (i) => C[i].lobe); re(geo.leaf, NS, (i) => C[S[i].cat].lobe);
    re(geo.halo, NC + NS, (i) => (i < NC ? C[i].lobe : C[S[i - NC].cat].lobe));
    re(geo.edges, geo.lobeIdx.length, (i) => geo.lobeIdx[i]);
  }, [theme, geo, mats, light]);

  useEffect(() => {
    // stable, generous bounds so raycasting never culls a growing node
    const big = new THREE.Sphere(new THREE.Vector3(), 420);
    [catMesh, leafMesh].forEach((r) => { if (r.current) r.current.boundingSphere = big; });
  }, [geo]);

  useEffect(() => {
    const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    mats.edge.uniforms.uMotion.value = reduced ? 0.35 : 1;
  }, [mats]);

  /* static instance positions (scale written each frame) */
  const tmp = useMemo(() => ({ m: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(), p: new THREE.Vector3(), s: new THREE.Vector3() }), []);

  useFrame((state, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    const t = state.clock.elapsedTime;
    const st = useStore.getState();
    const { focus, selected, hover, hoverLobe, matchSet, matchCats } = st;
    const searching = st.filtering;
    const k = 1 - Math.exp(-dt * 7);

    // categories
    const catAlpha = geo.core.getAttribute('aAlpha') as THREE.InstancedBufferAttribute;
    const shellAlpha = geo.shell.getAttribute('aAlpha') as THREE.InstancedBufferAttribute;
    for (let i = 0; i < NC; i++) {
      const c = C[i];
      let a = 1; let s = 1;
      if (focus !== null) {
        if (i === focus) { a = 1; s = 0.62; } else if (C[focus].related.includes(i)) { a = 0.42; s = 0.85; } else { a = 0.1; s = 0.75; }
      }
      if (searching) a = matchCats.has(i) ? (focus === null || i === focus ? Math.max(a, 0.95) : Math.max(a, 0.32)) : Math.min(a, i === focus ? 1 : 0.1);
      if (hoverLobe !== null && c.lobe !== hoverLobe) a *= 0.18;
      if (hover?.kind === 'cat' && hover.i === i) { s *= 1.22; a = Math.max(a, 0.9); }
      const r = revealOf(i);
      a *= smooth(0, 0.5, r); s *= backOut(r);
      anim.catA[i] += (a - anim.catA[i]) * k;
      anim.catS[i] += (s - anim.catS[i]) * k;
      const breathe = 1 + Math.sin(t * 1.3 + i * 1.7) * 0.035;
      const sc = c.radius * anim.catS[i] * breathe;
      tmp.p.set(...c.pos); tmp.s.setScalar(sc); tmp.q.identity();
      catMesh.current.setMatrixAt(i, tmp.m.compose(tmp.p, tmp.q, tmp.s));
      tmp.e.set(t * 0.21 + i, t * 0.17 + i * 0.5, 0); tmp.q.setFromEuler(tmp.e); tmp.s.setScalar(sc * 1.9);
      shellMesh.current.setMatrixAt(i, tmp.m.compose(tmp.p, tmp.q, tmp.s));
      catAlpha.array[i] = anim.catA[i];
      shellAlpha.array[i] = anim.catA[i] * (focus === i || hover?.i === i ? 1 : 0.6);
    }
    catMesh.current.instanceMatrix.needsUpdate = true; shellMesh.current.instanceMatrix.needsUpdate = true;
    catAlpha.needsUpdate = true; shellAlpha.needsUpdate = true;

    // leaves
    const leafAlpha = geo.leaf.getAttribute('aAlpha') as THREE.InstancedBufferAttribute;
    tmp.q.identity();
    for (let i = 0; i < NS; i++) {
      const sv = S[i]; const cat = sv.cat;
      let a: number; let s: number;
      if (focus === null) { a = 0.34; s = 0.6; } else if (cat === focus) { a = 1; s = 1; } else { a = 0.03; s = 0.45; }
      if (searching) {
        if (matchSet.has(i)) { a = 1; s = Math.max(s, 1.2); }
        else a = cat === focus ? 0.5 : Math.min(a, 0.045);
      }
      if (hoverLobe !== null && C[cat].lobe !== hoverLobe) a *= 0.12;
      if (hover?.kind === 'svc' && hover.i === i) { s *= 1.75; a = 1; }
      if (selected === i) { s = 2; a = 1; }
      const r = smooth(0.15, 1, revealOf(cat));
      a *= r; s *= r;
      anim.leafA[i] += (a - anim.leafA[i]) * k;
      anim.leafS[i] += (s - anim.leafS[i]) * k;
      tmp.p.set(...sv.pos); tmp.s.setScalar(Math.max(anim.leafS[i], 0.0001));
      leafMesh.current.setMatrixAt(i, tmp.m.compose(tmp.p, tmp.q, tmp.s));
      leafAlpha.array[i] = anim.leafA[i];
    }
    leafMesh.current.instanceMatrix.needsUpdate = true; leafAlpha.needsUpdate = true;

    // halos
    const ha = geo.halo.getAttribute('aAlpha') as THREE.BufferAttribute;
    const hs = geo.halo.getAttribute('aSize') as THREE.BufferAttribute;
    for (let i = 0; i < NC; i++) { ha.array[i] = anim.catA[i] * (focus === i ? 0.3 : 0.6); hs.array[i] = C[i].radius * 9 * anim.catS[i]; }
    for (let i = 0; i < NS; i++) { ha.array[NC + i] = anim.leafA[i] * (selected === i ? 0.95 : 0.5); hs.array[NC + i] = LEAF_R * 7.5 * anim.leafS[i]; }
    ha.needsUpdate = true; hs.needsUpdate = true;
    const cam = camera as THREE.PerspectiveCamera;
    mats.halo.uniforms.uScale.value = (size.height * gl.getPixelRatio()) / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2));

    // edges follow the visibility of what they connect
    const ea = geo.edges.getAttribute('aAlpha') as THREE.BufferAttribute;
    const arr = ea.array as Float32Array;
    for (const e of geo.metas) {
      let a: number;
      if (e.kind === 0) {
        a = 0.26;
        if (focus !== null) a = e.a === focus || e.b === focus ? 0.85 : 0.025;
        if (searching) a = matchCats.has(e.a) && matchCats.has(e.b) ? 0.5 : Math.min(a, 0.025);
        if (hoverLobe !== null && (C[e.a].lobe !== hoverLobe || C[e.b].lobe !== hoverLobe)) a *= 0.1;
        a *= Math.min(anim.catA[e.a], anim.catA[e.b]) > 0.05 ? 1 : 0.2;
      } else if (e.kind === 1) {
        a = anim.leafA[e.b] * (focus === null && !searching ? 0.22 : 0.4);
      } else {
        a = Math.min(anim.leafA[e.a], anim.leafA[e.b]) * 0.16;
      }
      for (let v = e.v0; v < e.v1; v++) arr[v] = a;
    }
    ea.needsUpdate = true;
    mats.edge.uniforms.uTime.value = t;
    mats.edge.uniforms.uAwake.value = live.awake;
  });

  /* ---------------- pointer: pick the first *visible* node ---------------- */
  const pick = (e: ThreeEvent<PointerEvent | MouseEvent>) => {
    for (const hit of e.intersections) {
      const id = hit.instanceId;
      if (id === undefined) continue;
      if (hit.object === catMesh.current && anim.catA[id] > 0.3) return { kind: 'cat' as const, i: id };
      if (hit.object === leafMesh.current && anim.leafA[id] > 0.22) return { kind: 'svc' as const, i: id };
    }
    return null;
  };
  const onMove = (e: ThreeEvent<PointerEvent>) => {
    if (e.pointerType === 'touch') return;
    e.stopPropagation();
    const h = pick(e);
    useStore.getState().setHover(h);
    document.body.style.cursor = h ? 'pointer' : '';
  };
  const onOut = () => { useStore.getState().setHover(null); document.body.style.cursor = ''; };
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 6) return;
    e.stopPropagation();
    const h = pick(e);
    if (!h) return;
    const st = useStore.getState();
    st.markInteracted();
    if (h.kind === 'cat') st.focusCategory(h.i);
    else st.select(h.i);
  };

  return (
    <group>
      <lineSegments geometry={geo.edges} material={mats.edge} frustumCulled={false} renderOrder={1} />
      <points geometry={geo.halo} material={mats.halo} frustumCulled={false} renderOrder={2} />
      <instancedMesh ref={shellMesh} args={[geo.shell, mats.shell, NC]} frustumCulled={false} renderOrder={3} raycast={() => null} />
      <instancedMesh ref={leafMesh} args={[geo.leaf, mats.leaf, NS]} frustumCulled={false} renderOrder={4}
        onPointerMove={onMove} onPointerOut={onOut} onClick={onClick} />
      <instancedMesh ref={catMesh} args={[geo.core, mats.core, NC]} frustumCulled={false} renderOrder={5}
        onPointerMove={onMove} onPointerOut={onOut} onClick={onClick} />
    </group>
  );
}
