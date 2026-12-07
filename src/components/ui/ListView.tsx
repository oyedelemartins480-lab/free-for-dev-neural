'use client';
import { useEffect, useMemo, useRef } from 'react';
import { motion } from 'framer-motion';
import { fmt, githubAnchor, graph, lobeColor } from '../../lib/graph';
import { useStore } from '../../lib/store';
import { IClose, IExternal } from './icons';

/** Accessible list fallback: the whole catalogue, grouped by lobe, filtered by the same search. */
export function ListView() {
  const query = useStore((s) => s.query);
  const tags = useStore((s) => s.tags);
  const filtering = useStore((s) => s.filtering);
  const matchSet = useStore((s) => s.matchSet);
  const theme = useStore((s) => s.theme);
  const webgl = useStore((s) => s.webgl);
  const focus = useStore((s) => s.focus);
  const { setList, select, clearFilters } = useStore.getState();
  const searching = filtering;
  const label = [query.trim() && `“${query.trim()}”`, ...[...tags]].filter(Boolean).join(' + ');
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (focus === null) return;
    const el = root.current?.querySelector(`#list-${graph.categories[focus].id}`);
    el?.scrollIntoView({ block: 'start' });
  }, [focus]);

  const groups = useMemo(() => graph.lobes.map((l, li) => ({
    l, li,
    cats: l.cats.map((ci) => {
      const c = graph.categories[ci];
      const svcs = graph.services.slice(c.start, c.start + c.count).filter((s) => !searching || matchSet.has(s.i));
      return { c, svcs };
    }).filter((x) => x.svcs.length > 0),
  })).filter((g) => g.cats.length > 0), [searching, matchSet]);

  const total = searching ? matchSet.size : graph.services.length;

  return (
    <motion.div
      className="list-view" role="dialog" aria-modal="true" aria-labelledby="list-title"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
    >
      <div className="list-inner" ref={root}>
        <header className="list-head">
          <div>
            <h2 id="list-title" className="list-title">{searching ? `Results for ${label}` : 'Every free tier'}</h2>
            <p className="muted tnum">{fmt(total)} services · {groups.reduce((n, g) => n + g.cats.length, 0)} categories{!webgl && ' · 3D view needs WebGL, so here is the list'}</p>
          </div>
          <div className="list-head-actions">
            {searching && <button type="button" className="btn ghost sm" onClick={() => clearFilters()}>Clear filters</button>}
            {webgl && <button type="button" className="icon-btn" onClick={() => setList(false)} aria-label="Close list view"><IClose /></button>}
          </div>
        </header>
        {groups.length === 0 && (
          <div className="results-empty big"><p>Nothing matches {label}.</p><button type="button" className="btn ghost sm" onClick={() => clearFilters()}>Show everything</button></div>
        )}
        {groups.map(({ l, li, cats }) => (
          <section key={l.id} className="list-lobe" style={{ ['--lobe' as string]: lobeColor(li, theme) }}>
            <h3 className="list-lobe-h"><span className="dot lg" style={{ background: 'var(--lobe)' }} />{l.name}</h3>
            {cats.map(({ c, svcs }) => (
              <details key={c.id} id={`list-${c.id}`} className="list-cat" open={searching || focus === c.i}>
                <summary>
                  <span className="list-cat-name">{c.name}</span>
                  <span className="muted tnum">{svcs.length}</span>
                </summary>
                <ul className="list-svcs">
                  {svcs.map((s) => (
                    <li key={s.i}>
                      <button type="button" className="list-svc" onClick={() => { select(s.i); if (webgl) setList(false); }}>
                        <span className="list-svc-top"><span className="list-svc-name">{s.name}</span><span className="muted list-svc-host">{s.host}</span></span>
                        <span className="list-svc-desc">{s.desc}</span>
                      </button>
                    </li>
                  ))}
                </ul>
                <a className="list-src" href={githubAnchor(c)} target="_blank" rel="noopener noreferrer">View this section on free-for.dev <IExternal width={14} height={14} /></a>
              </details>
            ))}
          </section>
        ))}
      </div>
    </motion.div>
  );
}
