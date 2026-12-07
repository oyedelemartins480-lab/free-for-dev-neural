import { create } from 'zustand';
import { graph, searchServices } from './graph';

export type Hover = { kind: 'cat' | 'svc'; i: number } | null;
export type Theme = 'dark' | 'light';

type State = {
  focus: number | null;      // focused category index
  selected: number | null;   // selected service index
  hover: Hover;
  query: string;
  tags: Set<string>;
  filtering: boolean;        // search text or filter chips active
  stack: number[];           // "My stack" — starred services
  stackOpen: boolean;
  matches: number[];
  matchSet: Set<number>;
  matchCats: Set<number>;
  hoverLobe: number | null;
  theme: Theme;
  explore: boolean;
  listOpen: boolean;
  helpOpen: boolean;
  resetTick: number;
  interacted: boolean;
  webgl: boolean;
  lowPower: boolean;
  focusCategory: (i: number | null) => void;
  select: (i: number | null) => void;
  step: (dir: 1 | -1) => void;
  setHover: (h: Hover) => void;
  setQuery: (q: string) => void;
  toggleTag: (t: string) => void;
  clearFilters: () => void;
  toggleStack: (i: number) => void;
  setStack: (ids: number[]) => void;
  setStackOpen: (v: boolean) => void;
  surprise: () => void;
  setHoverLobe: (l: number | null) => void;
  toggleTheme: () => void;
  setExplore: (v: boolean) => void;
  setList: (v: boolean) => void;
  setHelp: (v: boolean) => void;
  back: () => void;
  reset: () => void;
  markInteracted: () => void;
  setEnv: (e: Partial<Pick<State, 'webgl' | 'lowPower' | 'theme' | 'explore'>>) => void;
};

function compute(query: string, tags: Set<string>) {
  const matches = searchServices(query, tags);
  return {
    query, tags, matches,
    filtering: query.trim().length > 0 || tags.size > 0,
    matchSet: new Set(matches),
    matchCats: new Set(matches.map((i) => graph.services[i].cat)),
  };
}

const store = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* storage may be blocked */ } };

export const useStore = create<State>((set, get) => ({
  focus: null,
  selected: null,
  hover: null,
  query: '',
  tags: new Set(),
  filtering: false,
  stack: [],
  stackOpen: false,
  matches: [],
  matchSet: new Set(),
  matchCats: new Set(),
  hoverLobe: null,
  theme: 'dark',
  explore: true,
  listOpen: false,
  helpOpen: false,
  resetTick: 0,
  interacted: false,
  webgl: true,
  lowPower: false,
  focusCategory: (i) => set({ interacted: true, focus: i, selected: i === null ? null : get().selected !== null && graph.services[get().selected!].cat === i ? get().selected : null }),
  select: (i) => {
    if (i === null) return set({ selected: null });
    set({ selected: i, focus: graph.services[i].cat, interacted: true });
  },
  step: (dir) => {
    const s = get().selected;
    if (s === null) return;
    const c = graph.categories[graph.services[s].cat];
    const local = (graph.services[s].local + dir + c.count) % c.count;
    set({ selected: c.start + local });
  },
  setHover: (h) => {
    const cur = get().hover;
    if (cur?.kind === h?.kind && cur?.i === h?.i) return;
    set({ hover: h });
  },
  setQuery: (q) => set(compute(q, get().tags)),
  toggleTag: (t) => {
    const tags = new Set(get().tags);
    if (tags.has(t)) tags.delete(t); else tags.add(t);
    set(compute(get().query, tags));
  },
  clearFilters: () => set(compute('', new Set())),
  toggleStack: (i) => {
    const cur = get().stack;
    const stack = cur.includes(i) ? cur.filter((x) => x !== i) : [...cur, i];
    store('ffd-stack', JSON.stringify(stack.map((x) => graph.services[x].url)));
    set({ stack });
  },
  setStack: (ids) => set({ stack: ids }),
  setStackOpen: (v) => set({ stackOpen: v, listOpen: v ? false : get().listOpen, selected: v ? null : get().selected }),
  surprise: () => {
    const pool = get().filtering && get().matches.length ? get().matches : graph.services.map((s) => s.i);
    let i = pool[Math.floor(Math.random() * pool.length)];
    if (i === get().selected && pool.length > 1) i = pool[(pool.indexOf(i) + 1) % pool.length];
    set({ selected: i, focus: graph.services[i].cat, interacted: true });
  },
  setHoverLobe: (l) => set({ hoverLobe: l }),
  toggleTheme: () => { const t = get().theme === 'dark' ? 'light' : 'dark'; store('ffd-theme', t); set({ theme: t }); },
  setExplore: (v) => { store('ffd-explore', v ? '1' : '0'); set({ explore: v }); },
  setList: (v) => set({ listOpen: v, stackOpen: v ? false : get().stackOpen }),
  setHelp: (v) => set({ helpOpen: v }),
  back: () => {
    const { selected, focus, helpOpen, listOpen } = get();
    if (helpOpen) return set({ helpOpen: false });
    if (listOpen && selected === null) return set({ listOpen: false });
    if (get().stackOpen && selected === null) return set({ stackOpen: false });
    if (selected !== null) return set({ selected: null });
    if (focus !== null) return set({ focus: null });
    if (get().filtering) get().clearFilters();
  },
  reset: () => set((s) => ({ focus: null, selected: null, resetTick: s.resetTick + 1 })),
  markInteracted: () => { if (!get().interacted) set({ interacted: true }); },
  setEnv: (e) => set(e),
}));

/* Mutable, per-frame values shared between the scene and DOM overlays (never trigger React renders) */
export const live = {
  awake: 0,               // 0 → 1 neural awakening progress
  pointer: { x: 0, y: 0, nx: 0, ny: 0, inside: false },
};
