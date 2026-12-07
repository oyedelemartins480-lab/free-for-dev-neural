'use client';
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { fmt, graph, updatedLabel } from '../lib/graph';
import { live, useStore } from '../lib/store';
import { Search, type SearchHandle } from './ui/Search';
import { Panel } from './ui/Panel';
import { Hud } from './ui/Hud';
import { ListView } from './ui/ListView';
import { StackView } from './ui/StackView';
import { Help, Hint, LabelLayer, Loader, Tooltip } from './ui/Overlays';
import { Logo } from './ui/Logo';
import { IDice, IKeys, ILayers, IList, IMoon, IOrbit, IReset, ISun } from './ui/icons';

const Scene = lazy(() => import('./scene/Scene'));

function hasWebGL() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}
const read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };

/* hash routing: #<category-id> or #<category-id>--<service-slug> */
function parseHash(h: string) {
  const raw = h.replace(/^#/, ''); if (!raw) return { cat: null as number | null, svc: null as number | null };
  const [cid, sslug] = raw.split('--');
  const cat = graph.categories.find((c) => c.id === cid);
  if (!cat) return { cat: null, svc: null };
  const svc = sslug ? graph.services.slice(cat.start, cat.start + cat.count).find((s) => s.slug === sslug) : undefined;
  return { cat: cat.i, svc: svc ? svc.i : null };
}

export default function NeuralApp() {
  const theme = useStore((s) => s.theme);
  const explore = useStore((s) => s.explore);
  const listOpen = useStore((s) => s.listOpen);
  const stackOpen = useStore((s) => s.stackOpen);
  const stackCount = useStore((s) => s.stack.length);
  const webgl = useStore((s) => s.webgl);
  const focus = useStore((s) => s.focus);
  const selected = useStore((s) => s.selected);
  const [mounted, setMounted] = useState(false);
  const [ready, setReady] = useState(false);
  const search = useRef<SearchHandle>(null);

  /* environment */
  useEffect(() => {
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    const small = window.innerWidth < 720;
    const cores = navigator.hardwareConcurrency || 4;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const gl = hasWebGL();
    const t = read('ffd-theme'); const ex = read('ffd-explore');
    useStore.getState().setEnv({
      webgl: gl,
      lowPower: coarse || small || cores <= 4,
      theme: t === 'light' || t === 'dark' ? t : 'dark',
      explore: ex === null ? !reduced : ex === '1',
    });
    try {
      const urls: string[] = JSON.parse(read('ffd-stack') || '[]');
      const ids = urls.map((u) => graph.services.findIndex((s) => s.url === u)).filter((i) => i >= 0);
      useStore.getState().setStack(ids);
    } catch { /* ignore a corrupt saved stack */ }
    if (!gl) { useStore.getState().setList(true); setReady(true); }
    const h = parseHash(location.hash);
    if (h.svc !== null) useStore.getState().select(h.svc); else if (h.cat !== null) useStore.getState().focusCategory(h.cat);
    setMounted(true);
  }, []);

  /* keep the hash in step with what you are looking at (shareable links) */
  useEffect(() => {
    if (!mounted) return;
    let next = '';
    if (selected !== null) { const s = graph.services[selected]; next = `${graph.categories[s.cat].id}--${s.slug}`; }
    else if (focus !== null) next = graph.categories[focus].id;
    const cur = location.hash.replace(/^#/, '');
    if (cur !== next) {
      try { history.replaceState(null, '', next ? `#${next}` : location.pathname + location.search); } catch { /* sandboxed */ }
    }
  }, [focus, selected, mounted]);
  useEffect(() => {
    const on = () => { const h = parseHash(location.hash); const st = useStore.getState(); if (h.svc !== null) st.select(h.svc); else st.focusCategory(h.cat); };
    window.addEventListener('hashchange', on); return () => window.removeEventListener('hashchange', on);
  }, []);

  /* theme on the root element */
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
  }, [theme]);

  /* pointer → shared live state (particles react to it) */
  useEffect(() => {
    const move = (e: PointerEvent) => {
      const p = live.pointer; p.x = e.clientX; p.y = e.clientY; p.inside = true;
      p.nx = (e.clientX / window.innerWidth) * 2 - 1; p.ny = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    const leave = () => { live.pointer.inside = false; };
    window.addEventListener('pointermove', move, { passive: true });
    document.addEventListener('pointerleave', leave);
    return () => { window.removeEventListener('pointermove', move); document.removeEventListener('pointerleave', leave); };
  }, []);

  /* keyboard shortcuts */
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const st = useStore.getState();
      const typing = e.target instanceof HTMLElement && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable);
      if (e.key === 'Escape') { if (!typing) st.back(); return; }
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
      const onButton = e.target instanceof HTMLElement && (e.target.tagName === 'BUTTON' || e.target.tagName === 'A' || e.target.tagName === 'SUMMARY');
      if (e.key === '/') { e.preventDefault(); search.current?.focus(); }
      else if (e.key === ' ' && !onButton) { e.preventDefault(); st.reset(); }
      else if (e.key === 'ArrowRight' && st.selected !== null) st.step(1);
      else if (e.key === 'ArrowLeft' && st.selected !== null) st.step(-1);
      else if (e.key.toLowerCase() === 'e') st.setExplore(!st.explore);
      else if (e.key.toLowerCase() === 'r') st.surprise();
      else if (e.key.toLowerCase() === 's' && st.selected !== null) st.toggleStack(st.selected);
      else if (e.key.toLowerCase() === 'l') st.setList(!st.listOpen);
      else if (e.key.toLowerCase() === 't') st.toggleTheme();
      else if (e.key === '?') st.setHelp(!st.helpOpen);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);

  const onReady = useCallback(() => setTimeout(() => setReady(true), 250), []);
  const st = useStore.getState;

  return (
    <div className="app">
      <div className="backdrop" aria-hidden />
      {mounted && webgl && (
        <Suspense fallback={null}>
          <Scene onReady={onReady} />
        </Suspense>
      )}
      {mounted && webgl && <LabelLayer />}

      <header className="topbar">
        <a className="brand" href="#" onClick={(e) => { e.preventDefault(); st().reset(); }} aria-label="Free for Developers: back to overview">
          <Logo className="brand-mark" />
          <span className="brand-t">
            <span className="brand-name">free<span className="brand-dot">·</span>for<span className="brand-dot">·</span>dev</span>
            <span className="brand-sub">Neural map of <b className="tnum">{fmt(graph.services.length)}</b> free dev tiers</span>
          </span>
        </a>
        <Search ref={search} />
        <div className="actions">
          <button type="button" className="icon-btn" onClick={() => st().surprise()} aria-label="Surprise me: open a random free tier" title="Surprise me (R)"><IDice /></button>
          <button type="button" className={`icon-btn hide-sm ${explore ? 'on' : ''}`} onClick={() => st().setExplore(!explore)} aria-pressed={explore} aria-label="Explore mode: auto-rotate" title="Explore mode (E)"><IOrbit /></button>
          <button type="button" className="icon-btn hide-sm" onClick={() => st().reset()} aria-label="Reset camera" title="Reset camera (Space)"><IReset /></button>
          <button type="button" className={`icon-btn ${listOpen ? 'on' : ''}`} onClick={() => st().setList(!listOpen)} aria-pressed={listOpen} aria-label="List view" title="List view (L)"><IList /></button>
          <button type="button" className={`icon-btn badge-host ${stackOpen ? 'on' : ''}`} onClick={() => st().setStackOpen(!stackOpen)} aria-pressed={stackOpen} aria-label={`My stack, ${stackCount} saved`} title="My stack">
            <ILayers />{stackCount > 0 && <span className="badge tnum" aria-hidden>{stackCount}</span>}
          </button>
          <button type="button" className="icon-btn" onClick={() => st().toggleTheme()} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} title="Theme (T)">{theme === 'dark' ? <ISun /> : <IMoon />}</button>
          <button type="button" className="icon-btn hide-sm" onClick={() => st().setHelp(true)} aria-label="Keyboard shortcuts" title="Shortcuts (?)"><IKeys /></button>
        </div>
      </header>

      {webgl && <Hud />}
      {webgl && <Tooltip />}
      <Hint ready={ready} />
      <AnimatePresence>{listOpen && <ListView key="list" />}</AnimatePresence>
      <AnimatePresence>{stackOpen && <StackView key="stack" />}</AnimatePresence>
      <Panel />
      <Help />

      <footer className="credit">
        <span className="hide-sm">Catalogue from </span><a href="https://github.com/ripienaar/free-for-dev" target="_blank" rel="noopener noreferrer">free-for.dev</a><span className="hide-sm">, the community list on GitHub{updatedLabel() && ` · data from ${updatedLabel()}`}. Not affiliated.</span><span className="show-sm"> on GitHub · not affiliated</span>
      </footer>

      <Loader done={ready} />
    </div>
  );
}
