'use client';
import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { fmt, graph, lobeColor } from '../../lib/graph';
import { live, useStore } from '../../lib/store';
import { labelEls } from '../scene/Labels';
import { IClose } from './icons';

/* ---------------- Neural awakening loader ---------------- */
export function Loader({ done }: { done: boolean }) {
  return (
    <AnimatePresence>
      {!done && (
        <motion.div className="loader" initial={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.9, ease: [0.7, 0, 0.84, 0] } }} role="status" aria-live="polite">
          <svg className="loader-net" viewBox="0 0 120 80" aria-hidden>
            {[[20, 40, 60, 18], [20, 40, 60, 62], [60, 18, 100, 40], [60, 62, 100, 40], [60, 18, 60, 62], [20, 40, 100, 40]].map(([a, b, c, d], k) => (
              <line key={k} x1={a} y1={b} x2={c} y2={d} style={{ animationDelay: `${k * 0.12}s` }} />
            ))}
            {[[20, 40], [60, 18], [60, 62], [100, 40]].map(([x, y], k) => <circle key={k} cx={x} cy={y} r="4.5" style={{ animationDelay: `${k * 0.18}s` }} />)}
          </svg>
          <p className="loader-t">Waking {fmt(graph.services.length)} neurons</p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------------- Floating tooltip (follows pointer, no React re-render per move) ---------------- */
export function Tooltip() {
  const hover = useStore((s) => s.hover);
  const theme = useStore((s) => s.theme);
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const p = live.pointer;
      if (el.current) {
        const w = el.current.offsetWidth; const flip = p.x + w + 28 > window.innerWidth;
        el.current.style.transform = `translate3d(${flip ? p.x - w - 16 : p.x + 16}px, ${p.y + 16}px, 0)`;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  let title = ''; let sub = ''; let color = '';
  if (hover?.kind === 'cat') {
    const c = graph.categories[hover.i]; title = c.name; sub = `${c.count} free services · ${graph.lobes[c.lobe].name}`; color = lobeColor(c.lobe, theme);
  } else if (hover?.kind === 'svc') {
    const s = graph.services[hover.i]; const c = graph.categories[s.cat]; title = s.name; sub = `${c.short} · ${s.host}`; color = lobeColor(c.lobe, theme);
  }
  return (
    <div ref={el} className={`tooltip glass ${hover ? 'on' : ''}`} aria-hidden>
      <span className="dot" style={{ background: color }} />
      <span><b>{title}</b><small>{sub}</small></span>
    </div>
  );
}

/* ---------------- Labels drawn in DOM for crisp type ---------------- */
export function LabelLayer() {
  const focus = useStore((s) => s.focus);
  const filtering = useStore((s) => s.filtering);
  const stack = useStore((s) => s.stack);
  const matches = useStore((s) => s.matches);
  const selected = useStore((s) => s.selected);
  const theme = useStore((s) => s.theme);
  // leaf labels: focused cluster, search hits (capped) and the selected node
  const leafIds = new Set<number>();
  if (focus !== null) { const c = graph.categories[focus]; for (let i = c.start; i < c.start + c.count; i++) leafIds.add(i); }
  if (filtering) matches.slice(0, 60).forEach((i) => leafIds.add(i));
  const stacked = new Set(stack);
  if (selected !== null) leafIds.add(selected);
  return (
    <div className="labels" aria-hidden>
      {graph.categories.map((c, i) => (
        <div key={c.id} ref={(n) => { labelEls.cats[i] = n; }} className={`label cat ${focus === i ? 'cur' : ''}`} style={{ ['--lobe' as string]: lobeColor(c.lobe, theme) }}>
          {c.short}
        </div>
      ))}
      {[...leafIds].map((i) => (
        <div key={i} ref={(n) => { if (n) labelEls.leaves.set(i, n); else labelEls.leaves.delete(i); }} className={`label leaf ${selected === i ? 'cur' : ''}`}>
          {stacked.has(i) && <span className="star" aria-hidden>★ </span>}{graph.services[i].name}
        </div>
      ))}
    </div>
  );
}

/* ---------------- Shortcuts dialog ---------------- */
const KEYS: [string, string][] = [['/', 'Search'], ['R', 'Surprise me'], ['S', 'Add / remove from my stack'], ['Space', 'Reset camera'], ['Esc', 'Back / close'], ['← →', 'Previous / next service'], ['E', 'Toggle Explore mode'], ['L', 'List view'], ['T', 'Light / dark'], ['?', 'This help']];
export function Help() {
  const open = useStore((s) => s.helpOpen);
  const setHelp = useStore((s) => s.setHelp);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setHelp(false)}>
          <motion.div className="help glass" role="dialog" aria-modal="true" aria-labelledby="help-t" onClick={(e) => e.stopPropagation()}
            initial={{ scale: 0.96, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.96, opacity: 0 }} transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}>
            <div className="panel-top"><h2 id="help-t" className="help-t">Getting around</h2><button type="button" className="icon-btn" onClick={() => setHelp(false)} aria-label="Close help"><IClose /></button></div>
            <ul className="help-list">
              <li><span>Drag</span><span>Orbit the network</span></li>
              <li><span>Scroll / pinch</span><span>Zoom</span></li>
              <li><span>Right-drag / two fingers</span><span>Pan</span></li>
              <li><span>Click a big node</span><span>Dive into a category</span></li>
              <li><span>Click a small node</span><span>Open the free tier</span></li>
            </ul>
            <ul className="help-list keys">
              {KEYS.map(([k, d]) => <li key={k}><kbd className="kbd">{k}</kbd><span>{d}</span></li>)}
            </ul>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------------- First-visit hint ---------------- */
export function Hint({ ready }: { ready: boolean }) {
  const interacted = useStore((s) => s.interacted);
  return (
    <AnimatePresence>
      {ready && !interacted && (
        <motion.p className="hint" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0, transition: { delay: 2.4, duration: 0.5 } }} exit={{ opacity: 0, transition: { duration: 0.3 } }}>
          <span className="hide-sm">Drag to orbit · scroll to zoom · click a glowing node</span>
          <span className="show-sm">Drag to orbit · pinch to zoom · tap a node</span>
        </motion.p>
      )}
    </AnimatePresence>
  );
}
