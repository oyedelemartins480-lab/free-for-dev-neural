import catalog from '../data/catalog.json';

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */
export type RawService = { n: string; u: string; h: string; d: string; t: string[] };
export type RawCategory = {
  id: string; name: string; short: string; lobe: number; anchor: string; services: RawService[];
};

export type Lobe = { id: string; name: string; dark: string; light: string; count: number; cats: number[] };
export type Category = {
  i: number; id: string; name: string; short: string; lobe: number; anchor: string;
  pos: [number, number, number]; radius: number; cluster: number; start: number; count: number;
  related: number[]; delay: number;
};
export type Service = {
  i: number; name: string; url: string; host: string; desc: string; tags: string[];
  cat: number; pos: [number, number, number]; local: number; slug: string; hay: string;
};

/* ------------------------------------------------------------------ */
/*  Palette — one hue per lobe, tuned for dark (neon) and light (ink)  */
/* ------------------------------------------------------------------ */
const LOBE_COLORS: [string, string][] = [
  ['#4FD1FF', '#0B6E99'], // Infrastructure
  ['#A594FF', '#5B45D6'], // Build & Ship
  ['#FF6FD8', '#B0218A'], // AI & Data
  ['#FFB454', '#A85F00'], // Observe & Secure
  ['#5CF2A6', '#0C7A4C'], // Talk & Transact
  ['#7AA5FF', '#2453C9'], // Collaborate & Create
  ['#FF8A7A', '#B23A2A'], // Learn & Explore
];

/* deterministic RNG so the brain looks the same for everyone */
function mulberry32(a: number) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
type V = [number, number, number];
const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a: V, s: number): V => [a[0] * s, a[1] * s, a[2] * s];
const len = (a: V) => Math.hypot(a[0], a[1], a[2]);
const norm = (a: V): V => mul(a, 1 / (len(a) || 1));

function fibSphere(n: number, i: number): V {
  const y = 1 - ((i + 0.5) / n) * 2;
  const r = Math.sqrt(1 - y * y);
  const th = i * 2.399963229728653;
  return [Math.cos(th) * r, y, Math.sin(th) * r];
}
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/* ------------------------------------------------------------------ */
/*  Build graph (once)                                                 */
/* ------------------------------------------------------------------ */
function build() {
  const raw = catalog as unknown as { lobes: { id: string; name: string }[]; categories: RawCategory[]; links: number[][]; source: string; updated?: string };
  const rand = mulberry32(20260916);
  const SHELL = 64;
  const STRETCH: V = [1.28, 0.92, 1.0]; // brain-ish ellipsoid

  const lobes: Lobe[] = raw.lobes.map((l, i) => ({ ...l, dark: LOBE_COLORS[i][0], light: LOBE_COLORS[i][1], count: 0, cats: [] }));
  const lobeCenters: V[] = lobes.map((_, i) => fibSphere(lobes.length, i));

  // initial category directions: sunflower cap around each lobe centre
  const dirs: V[] = [];
  const perLobeIdx: number[] = lobes.map(() => 0);
  raw.categories.forEach((c) => {
    const lc = lobeCenters[c.lobe];
    const k = perLobeIdx[c.lobe]++;
    const t1 = norm(Math.abs(lc[1]) > 0.9 ? [1, 0, 0] : [-lc[2], 0, lc[0]]);
    const t2: V = [lc[1] * t1[2] - lc[2] * t1[1], lc[2] * t1[0] - lc[0] * t1[2], lc[0] * t1[1] - lc[1] * t1[0]];
    const r = 0.26 * Math.sqrt(k + 0.5);
    const ph = k * 2.399963;
    dirs.push(norm(add(lc, add(mul(t1, Math.cos(ph) * r), mul(t2, Math.sin(ph) * r)))));
  });

  const clusterR = raw.categories.map((c) => 2.4 + 1.02 * Math.sqrt(c.services.length));
  const shellR = raw.categories.map(() => SHELL * (0.86 + rand() * 0.26));
  const toWorld = (d: V, i: number): V => [d[0] * shellR[i] * STRETCH[0], d[1] * shellR[i] * STRETCH[1], d[2] * shellR[i] * STRETCH[2]];

  // relax: repel overlapping clusters, keep lobes cohesive
  for (let it = 0; it < 140; it++) {
    const pos = dirs.map((d, i) => toWorld(d, i));
    for (let a = 0; a < dirs.length; a++) {
      let f: V = [0, 0, 0];
      for (let b = 0; b < dirs.length; b++) {
        if (a === b) continue;
        const dv = sub(pos[a], pos[b]);
        const dl = len(dv);
        const min = clusterR[a] + clusterR[b] + 5;
        if (dl < min) f = add(f, mul(norm(dv), (min - dl) * 0.012));
      }
      const lc = lobeCenters[raw.categories[a].lobe];
      f = add(f, mul(sub(lc, dirs[a]), 0.01));
      dirs[a] = norm(add(dirs[a], mul(f, 1 / SHELL * 6)));
    }
  }

  const categories: Category[] = [];
  const services: Service[] = [];
  raw.categories.forEach((c, i) => {
    const pos = toWorld(dirs[i], i);
    const n = c.services.length;
    const cl = clusterR[i];
    const start = services.length;
    c.services.forEach((s, j) => {
      const d = fibSphere(n, j);
      const rr = cl * (0.62 + 0.38 * Math.cbrt(rand()));
      const jitter: V = [(rand() - 0.5) * 0.9, (rand() - 0.5) * 0.9, (rand() - 0.5) * 0.9];
      services.push({
        i: services.length, name: s.n, url: s.u, host: s.h, desc: s.d, tags: s.t, cat: i, local: j,
        pos: add(add(pos, mul(d, rr)), jitter),
        slug: slugify(s.n).slice(0, 40) || String(j),
        hay: `${s.n} ${s.h} ${s.d} ${s.t.join(' ')} ${c.name}`.toLowerCase(),
      });
    });
    lobes[c.lobe].count += n;
    lobes[c.lobe].cats.push(i);
    categories.push({
      i, id: c.id, name: c.name, short: c.short, lobe: c.lobe, anchor: c.anchor, pos,
      radius: 1.5 + 0.2 * Math.sqrt(n), cluster: cl, start, count: n, related: [], delay: 0,
    });
  });

  // edges between categories: explicit cross links + nearest lobe-mates
  const catEdges: [number, number][] = [];
  const seen = new Set<string>();
  const pushEdge = (a: number, b: number) => {
    const k = a < b ? `${a}-${b}` : `${b}-${a}`;
    if (a === b || seen.has(k)) return;
    seen.add(k); catEdges.push([a, b]);
  };
  raw.links.forEach(([a, b]) => {
    pushEdge(a, b);
    categories[a].related.push(b); categories[b].related.push(a);
  });
  categories.forEach((c) => {
    const mates = lobes[c.lobe].cats.filter((o) => o !== c.i)
      .sort((x, y) => len(sub(categories[x].pos, c.pos)) - len(sub(categories[y].pos, c.pos)));
    mates.slice(0, 2).forEach((m) => pushEdge(c.i, m));
  });
  // awakening order: ripple out from the first lobe
  const origin = categories[0].pos;
  const maxD = Math.max(...categories.map((c) => len(sub(c.pos, origin))));
  categories.forEach((c) => { c.delay = len(sub(c.pos, origin)) / maxD; });

  // same product listed in several categories (key: host, or host + owner for code hosts)
  const keyOf = (s: Service) => {
    try {
      const u = new URL(s.url); const h = u.hostname.replace(/^www\./, '');
      if (!h) return '';
      if (/^(github\.com|gitlab\.com|bitbucket\.org)$/.test(h)) return `${h}/${u.pathname.split('/')[1] || ''}`;
      return h;
    } catch { return ''; }
  };
  const byKey = new Map<string, number[]>();
  services.forEach((s) => { const k = keyOf(s); if (!k) return; const a = byKey.get(k) ?? []; a.push(s.i); byKey.set(k, a); });
  const siblings = services.map((s) => (byKey.get(keyOf(s)) ?? []).filter((o) => o !== s.i && services[o].cat !== s.cat));

  return { lobes, categories, services, catEdges, siblings, source: raw.source, updated: raw.updated ?? '' };
}

export const graph = build();
export const TOTAL = graph.services.length;

/* ------------------------------------------------------------------ */
/*  Search                                                             */
/* ------------------------------------------------------------------ */
/** Filter chips shown in the UI (tags are derived from each free-tier description). */
export const FILTERS = ['No credit card', 'Open source', 'AI', 'Database', 'Self-hostable', 'Unlimited'] as const;

export function searchServices(q: string, tags: Set<string> = new Set()): number[] {
  const terms = q.toLowerCase().trim().split(/\s+/).filter(Boolean);
  if (!terms.length && !tags.size) return [];
  const scored: { i: number; s: number }[] = [];
  for (const s of graph.services) {
    if (tags.size && ![...tags].every((t) => s.tags.includes(t))) continue;
    let ok = true; let score = 0;
    const nm = s.name.toLowerCase();
    for (const t of terms) {
      if (!s.hay.includes(t)) { ok = false; break; }
      score += nm.startsWith(t) ? 6 : nm.includes(t) ? 4 : s.tags.some((x) => x.toLowerCase().includes(t)) ? 2 : 1;
    }
    if (ok) scored.push({ i: s.i, s: score });
  }
  return scored.sort((a, b) => b.s - a.s || graph.services[a.i].name.localeCompare(graph.services[b.i].name)).map((x) => x.i);
}

export const lobeColor = (lobe: number, theme: 'dark' | 'light') => (theme === 'dark' ? graph.lobes[lobe].dark : graph.lobes[lobe].light);
export const githubAnchor = (c: Category) => `${graph.source}#${c.anchor}`;
export const fmt = (n: number) => n.toLocaleString('en-US');
export const updatedLabel = () => {
  if (!graph.updated) return '';
  const [y, m, d] = graph.updated.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
};
/** A shareable Markdown list of the user's free stack, grouped by category. */
export function stackMarkdown(ids: number[]) {
  const byCat = new Map<number, number[]>();
  ids.forEach((i) => { const c = graph.services[i].cat; byCat.set(c, [...(byCat.get(c) ?? []), i]); });
  const lines = ['## My free dev stack', ''];
  [...byCat.entries()].sort((a, b) => a[0] - b[0]).forEach(([c, list]) => {
    lines.push(`### ${graph.categories[c].name}`);
    list.forEach((i) => { const s = graph.services[i]; lines.push(`- [${s.name}](${s.url}) — ${s.desc.split(/(?<=\.)\s/)[0]}`); });
    lines.push('');
  });
  lines.push('_Built with the Free for Developers neural map · data from [free-for.dev](https://github.com/ripienaar/free-for-dev)_');
  return lines.join('\n');
}
