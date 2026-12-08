# Free for Developers — Neural Network of Free Dev Tools

**Live:** https://free-for-dev-neural.vercel.app/

![The free-for.dev catalogue as a glowing 3D neural network](docs/preview.jpg)

An interactive 3D knowledge graph of the entire [free-for.dev](https://github.com/ripienaar/free-for-dev) catalogue:
**1,342 free developer tiers across 57 categories**, arranged as a living brain with 7 colour-coded lobes.

- Every category is a glowing neuron; every service is a smaller node orbiting it.
- Curved "axons" pulse with light between related categories (CI/CD ↔ Testing ↔ Source Code Repos, Generative AI ↔ Code Generation, …).
- Click a category to dolly into its cluster; click a service for its free-tier details, tags and link.
- Live search plus filter chips (**No credit card · Open source · AI · Database · Self-hostable · Unlimited**) light up matching nodes across the whole network.
- **My stack:** star the free tiers you want (host, DB, auth, email…) and copy the whole stack as Markdown for your project's README.
- **Also listed in:** see the same product across its other categories.
- **Surprise me:** jump to a random free tier (or a random one within your current filters).
- **Always fresh:** a weekly GitHub Action rebuilds the data from free-for.dev; the page shows the data date.

![A category in focus with a service's free-tier details open](docs/detail.jpg)

## Stack

Next.js 15 (App Router, static export) · React 19 · React Three Fiber 9 · Drei (CameraControls) · Framer Motion · Zustand · TypeScript.

Performance choices: all 1,399 nodes are drawn with **3 instanced meshes + 1 point cloud**, edges are a **single `LineSegments`** with a custom pulse shader,
per-frame state lives in typed arrays (no React re-renders while animating), labels are DOM elements projected each frame with greedy collision-avoidance,
and phones get fewer particles, lower geometry detail and a capped pixel ratio.

## Run it

```bash
npm install
npm run dev          # http://localhost:3000
npm run build        # static site in ./out — deploy to Vercel, Netlify or GitHub Pages
npm run build:single # optional: the whole app as one self-contained HTML file in ./dist-single
```

## Deploy

**Vercel (production).** The live site is deployed on [Vercel](https://free-for-dev-neural.vercel.app/): import the repo, keep the Next.js defaults, and every push to `main` redeploys.

**GitHub Pages (optional).** The `Deploy to GitHub Pages` workflow can also publish the static export: set **Settings → Pages → Source** to **GitHub Actions**. It reads the Pages settings, so it builds correctly for `https://<username>.github.io/<repo>/` or a custom domain.

Netlify works too (`npm run build`, output folder `out`).

## Refresh the data

The graph is generated from the real free-for.dev README:

```bash
curl -sSL -o README.source.md https://raw.githubusercontent.com/ripienaar/free-for-dev/master/README.md
npm run data -- README.source.md   # writes src/data/catalog.json
```

Lobes, short labels, tag rules and cross-category links live at the top of `scripts/build-data.py`.

The `Refresh free-for.dev data` workflow does this automatically every Monday and commits only when the catalogue really changed
(which then redeploys the site). Run it any time from the **Actions** tab.

## Controls

| Input | Action |
|---|---|
| Drag / scroll / right-drag | Orbit / zoom / pan |
| `/` | Focus search |
| `Space` | Reset camera |
| `Esc` | Back (close panel → leave category → clear search) |
| `←` `→` | Previous / next service in the category |
| `R` | Surprise me (random free tier) |
| `S` | Add / remove the open service from My stack |
| `E` | Toggle Explore mode (slow auto-orbit) |
| `L` | List view (accessible fallback; also shown automatically without WebGL) |
| `T` | Light / dark |
| `?` | Shortcuts |

Deep links: `#ci-and-cd` opens a category, `#managed-data-services--neon` opens a service.

## Project layout

```
app/                    Next.js route, metadata (SEO), client-only mount
src/data/catalog.json   generated catalogue
src/lib/graph.ts        layout (lobe-clustered ellipsoid, relaxed to avoid overlaps), search
src/lib/store.ts        app state (Zustand) + per-frame shared values
src/components/scene/   Network (instanced nodes, halos, edges), Particles, CameraRig, Labels, shaders
src/components/ui/      Search, detail Panel, HUD/legend, ListView, overlays
scripts/build-data.py   README → catalog.json
```

## Roadmap

- **Stack templates:** "SaaS starter", "AI side project", "Student portfolio": one click lights up a path of free tools through the brain.
- **Shareable stacks:** encode a stack in the URL so others can open your exact free stack.
- **Limit comparisons:** parse the numbers in free tiers (GB, requests/month, users) and compare services side by side.
- **Freshness signals:** flag services whose free tier text changed recently (diff of weekly refreshes).
- **Service-level links:** connect tools that work well together (e.g. Neon ↔ Vercel ↔ Clerk), not just categories.

## Credit

All service data comes from [ripienaar/free-for-dev](https://github.com/ripienaar/free-for-dev) and its contributors.
This project is an independent visualisation and is not affiliated with it. Free tiers change, so always check the provider.
