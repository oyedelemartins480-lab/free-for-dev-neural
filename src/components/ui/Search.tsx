'use client';
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FILTERS, fmt, graph, lobeColor } from '../../lib/graph';
import { useStore } from '../../lib/store';
import { IClose, ISearch } from './icons';

const SUGGEST = ['postgres', 'LLM', 'static hosting', 'auth', 'uptime', 'email API', 'open source'];

export type SearchHandle = { focus: () => void };

export const Search = forwardRef<SearchHandle>(function Search(_, ref) {
  const query = useStore((s) => s.query);
  const matches = useStore((s) => s.matches);
  const matchCats = useStore((s) => s.matchCats);
  const theme = useStore((s) => s.theme);
  const setQuery = useStore((s) => s.setQuery);
  const tags = useStore((s) => s.tags);
  const filtering = useStore((s) => s.filtering);
  const toggleTag = useStore((s) => s.toggleTag);
  const clearFilters = useStore((s) => s.clearFilters);
  const select = useStore((s) => s.select);
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  useImperativeHandle(ref, () => ({ focus: () => { input.current?.focus(); input.current?.select(); } }));
  useEffect(() => setActive(0), [query, tags]);

  const shown = matches.slice(0, 7);
  const q = query.trim();
  const choose = (i: number) => { select(i); setOpen(false); input.current?.blur(); };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, shown.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    else if (e.key === 'Enter' && shown[active] !== undefined) { e.preventDefault(); choose(shown[active]); }
    else if (e.key === 'Escape') { e.stopPropagation(); if (filtering) clearFilters(); else input.current?.blur(); }
  };

  return (
    <div className="search" onFocus={() => setOpen(true)} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
      <label className="search-box">
        <ISearch className="search-ico" />
        <span className="sr-only">Search free tiers</span>
        <input
          ref={input}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onKey}
          placeholder={`Search ${fmt(graph.services.length)} free tiers`}
          role="combobox"
          aria-expanded={open && filtering}
          aria-controls="search-results"
          aria-activedescendant={shown[active] !== undefined ? `res-${shown[active]}` : undefined}
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="search"
        />
        {tags.size > 0 && <span className="filter-pill tnum">{tags.size} {tags.size === 1 ? 'filter' : 'filters'}</span>}
        {filtering ? (
          <button className="icon-btn sm" type="button" onClick={() => { clearFilters(); input.current?.focus(); }} aria-label="Clear search and filters"><IClose /></button>
        ) : (
          <kbd className="kbd" aria-hidden>/</kbd>
        )}
      </label>

      <AnimatePresence>
        {open && (
          <motion.div
            className="results glass"
            initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="filters" role="group" aria-label="Filter free tiers">
              {FILTERS.map((f) => (
                <button key={f} type="button" className={`chip filter ${tags.has(f) ? 'on' : ''}`} aria-pressed={tags.has(f)} onClick={() => toggleTag(f)}>{f}</button>
              ))}
            </div>
            {!filtering && (
              <div className="results-empty">
                <p className="muted">Try a search</p>
                <div className="chips">
                  {SUGGEST.map((s) => <button key={s} type="button" className="chip" onClick={() => setQuery(s)}>{s}</button>)}
                </div>
              </div>
            )}
            {filtering && matches.length === 0 && (
              <div className="results-empty">
                <p>No free tiers match {[q && `“${q}”`, ...tags].filter(Boolean).join(' + ')}.</p>
                <p className="muted">Check the spelling, or try a broader word like <button type="button" className="link" onClick={() => setQuery('database')}>database</button> or <button type="button" className="link" onClick={() => setQuery('hosting')}>hosting</button>.</p>
              </div>
            )}
            {filtering && matches.length > 0 && (
              <>
                <p className="results-sum" aria-live="polite">
                  <b>{fmt(matches.length)}</b> {matches.length === 1 ? 'match' : 'matches'} across <b>{matchCats.size}</b> {matchCats.size === 1 ? 'category' : 'categories'} · lit up in the network
                </p>
                <ul id="search-results" role="listbox" className="results-list">
                  {shown.map((i, k) => {
                    const s = graph.services[i]; const c = graph.categories[s.cat];
                    return (
                      <li key={i} id={`res-${i}`} role="option" aria-selected={k === active}>
                        <button type="button" className={`res ${k === active ? 'on' : ''}`} onMouseEnter={() => setActive(k)} onClick={() => choose(i)}>
                          <span className="dot" style={{ background: lobeColor(c.lobe, theme) }} />
                          <span className="res-main"><span className="res-name">{s.name}</span><span className="res-sub">{c.short}</span></span>
                          <span className="res-host">{s.host}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
                {matches.length > shown.length && <p className="results-more muted">+{fmt(matches.length - shown.length)} more glowing in the graph, or open the list view</p>}
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});
