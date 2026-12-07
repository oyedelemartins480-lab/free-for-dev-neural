'use client';
import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { fmt, githubAnchor, graph, lobeColor } from '../../lib/graph';
import { useStore } from '../../lib/store';
import { IBack, IExternal } from './icons';

const ease = [0.16, 1, 0.3, 1] as const;

export function Hud() {
  const focus = useStore((s) => s.focus);
  return (
    <div className="hud">
      <AnimatePresence mode="wait" initial={false}>
        {focus === null ? (
          <motion.div key="legend" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }} transition={{ duration: 0.25, ease }}>
            <Legend />
          </motion.div>
        ) : (
          <motion.div key={`cat-${focus}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }} transition={{ duration: 0.28, ease }}>
            <CategoryCard i={focus} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Legend() {
  const theme = useStore((s) => s.theme);
  const setHoverLobe = useStore((s) => s.setHoverLobe);
  const [pinned, setPinned] = useState<number | null>(null);
  const hover = (l: number | null) => setHoverLobe(l ?? pinned);
  return (
    <div className="legend glass" onMouseLeave={() => hover(null)}>
      <p className="legend-h"><span>Lobes</span><span className="muted tnum">{graph.categories.length} categories</span></p>
      <ul className="legend-list">
        {graph.lobes.map((l, i) => (
          <li key={l.id}>
            <button
              type="button"
              className={`legend-item ${pinned === i ? 'on' : ''}`}
              aria-pressed={pinned === i}
              onMouseEnter={() => hover(i)}
              onFocus={() => hover(i)}
              onBlur={() => hover(null)}
              onClick={() => { const p = pinned === i ? null : i; setPinned(p); setHoverLobe(p); }}
            >
              <span className="dot lg" style={{ background: lobeColor(i, theme), boxShadow: theme === 'dark' ? `0 0 12px ${lobeColor(i, theme)}` : 'none' }} />
              <span className="legend-name">{l.name}</span>
              <span className="legend-n tnum">{fmt(l.count)}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function CategoryCard({ i }: { i: number }) {
  const theme = useStore((s) => s.theme);
  const selected = useStore((s) => s.selected);
  const { focusCategory, setList } = useStore.getState();
  const c = graph.categories[i];
  const lobe = graph.lobes[c.lobe];
  const related = [...new Set(c.related)];
  return (
    <div className="cat-card glass" style={{ ['--lobe' as string]: lobeColor(c.lobe, theme) }}>
      <nav className="crumbs" aria-label="Breadcrumb">
        <button type="button" className="crumb" onClick={() => focusCategory(null)}>Network</button>
        <span aria-hidden>›</span><span className="crumb static">{lobe.name}</span>
        {selected !== null && <><span aria-hidden>›</span><span className="crumb static cur">{c.short}</span></>}
      </nav>
      <h1 className="cat-title">{c.name}</h1>
      <p className="cat-meta"><span className="dot" style={{ background: 'var(--lobe)' }} /><b className="tnum">{c.count}</b> free {c.count === 1 ? 'service' : 'services'} · tap a node to open it</p>
      {related.length > 0 && (
        <div className="related">
          <p className="sec-label">Connected categories</p>
          <div className="chips">
            {related.map((r) => (
              <button key={r} type="button" className="chip rel" onClick={() => focusCategory(r)}>
                <span className="dot" style={{ background: lobeColor(graph.categories[r].lobe, theme) }} />{graph.categories[r].short}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="cat-actions">
        <button type="button" className="btn ghost sm" onClick={() => focusCategory(null)}><IBack width={18} height={18} /><span className="hide-sm">Back to overview</span><span className="show-sm">Overview</span></button>
        <button type="button" className="btn ghost sm" onClick={() => setList(true)}>List view</button>
        <a className="btn ghost sm icon-only" href={githubAnchor(c)} target="_blank" rel="noopener noreferrer" aria-label={`${c.name} on free-for.dev`}><IExternal width={18} height={18} /></a>
      </div>
    </div>
  );
}
