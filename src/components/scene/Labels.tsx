'use client';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { graph } from '../../lib/graph';
import { useStore } from '../../lib/store';
import { anim } from './Network';

/** DOM labels registry — the label layer (outside <Canvas>) fills it, the projector moves it. */
export const labelEls = {
  cats: [] as (HTMLDivElement | null)[],
  leaves: new Map<number, HTMLDivElement>(),
};

type Item = { el: HTMLDivElement; x: number; y: number; w: number; h: number; pri: number; op: number };
const v = new THREE.Vector3();
const camPos = new THREE.Vector3();
const dims = new WeakMap<HTMLElement, [number, number]>();
const measure = (el: HTMLElement): [number, number] => {
  let d = dims.get(el);
  if (!d || !d[0]) { d = [el.offsetWidth, el.offsetHeight]; if (d[0]) dims.set(el, d); }
  return d[0] ? d : [80, 20];
};

/** Projects node positions to screen each frame with greedy collision-avoidance (no overlapping text). */
export function LabelProjector() {
  const { camera, size } = useThree();
  useFrame(() => {
    const st = useStore.getState();
    const cam = camera as THREE.PerspectiveCamera;
    const pxPerUnit = size.height / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2));
    camera.getWorldPosition(camPos);
    const items: Item[] = [];
    const hidden: HTMLDivElement[] = [];

    const place = (el: HTMLDivElement, pos: [number, number, number], radius: number, alpha: number, pri: number) => {
      v.set(pos[0], pos[1], pos[2]);
      const dist = v.distanceTo(camPos);
      v.project(camera);
      if (v.z > 1 || alpha < 0.12 || Math.abs(v.x) > 1.15 || Math.abs(v.y) > 1.15) { hidden.push(el); return; }
      const x = (v.x * 0.5 + 0.5) * size.width;
      const y = (-v.y * 0.5 + 0.5) * size.height + (radius * pxPerUnit) / dist + 8;
      const [w, h] = measure(el);
      items.push({ el, x, y, w, h, pri: pri - dist * 0.01, op: alpha });
    };

    graph.categories.forEach((c, i) => {
      const el = labelEls.cats[i]; if (!el) return;
      const hov = st.hover?.kind === 'cat' && st.hover.i === i;
      const pri = (st.focus === i ? 1e6 : 0) + (hov ? 2e6 : 0) + c.count;
      const a = st.focus !== null && st.focus !== i ? anim.catA[i] * (hov ? 1 : 0.9) : anim.catA[i];
      place(el, c.pos, c.radius * anim.catS[i] * 1.6, a, pri);
    });
    labelEls.leaves.forEach((el, i) => {
      const s = graph.services[i];
      const hov = st.hover?.kind === 'svc' && st.hover.i === i;
      const pri = (st.selected === i ? 3e6 : 0) + (hov ? 2.5e6 : 0) + (st.matchSet.has(i) ? 1000 : 0) + 500;
      place(el, s.pos, 0.55 * anim.leafS[i] * 1.4, anim.leafA[i], pri);
    });

    items.sort((a, b) => b.pri - a.pri);
    const placed: Item[] = [];
    for (const it of items) {
      const l = it.x - it.w / 2 - 3; const r = it.x + it.w / 2 + 3; const tp = it.y - 2; const bt = it.y + it.h + 2;
      const clash = placed.some((p) => !(r < p.x - p.w / 2 || l > p.x + p.w / 2 || bt < p.y || tp > p.y + p.h));
      if (clash) { hidden.push(it.el); continue; }
      placed.push(it);
      it.el.style.transform = `translate3d(${(it.x - it.w / 2).toFixed(1)}px, ${it.y.toFixed(1)}px, 0)`;
      it.el.style.opacity = Math.min(1, it.op * 1.1).toFixed(3);
      it.el.style.visibility = 'visible';
    }
    for (const el of hidden) { el.style.opacity = '0'; el.style.visibility = 'hidden'; }
  });
  return null;
}
