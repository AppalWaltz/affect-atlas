# Affect Atlas

An interactive, directed-acyclic map of emotion vocabulary. Each feeling is a
node; edges point from broad states to more specialized ones. Nodes can have
**multiple parents** (e.g. *Nostalgia* descends from both *Melancholy* and
*Fondness*), which is why the data is a DAG rather than a tree.

The interface shows a local "hourglass" neighborhood — the focused word, its
parents above, its specializations below — laid out automatically with Dagre and
rendered with React Flow. A sidebar carries the definition, the placement logic,
and the faceted metadata. Node color encodes affect: hue runs from cool (negative
valence) to warm (positive valence), saturation tracks arousal — so the graph
doubles as a Russell-circumplex affect map.

## Run locally

```bash
npm install
npm run dev
```

Open the printed localhost URL.

## Build

```bash
npm run build      # outputs to dist/
npm run preview    # serve the build locally
```

## Deploy to GitHub Pages

1. Create a repo (e.g. `affect-atlas`) and push this folder to `main`.
2. In the repo: **Settings → Pages → Build and deployment → Source = GitHub Actions**.
3. The included workflow (`.github/workflows/deploy.yml`) builds on every push to
   `main` and sets the Vite `base` to `/<repo-name>/` automatically.

If your repo name is not `affect-atlas`, no change is needed for the Action (it
reads the repo name). For local builds, set `VITE_BASE=/your-repo-name/` or edit
the fallback in `vite.config.js`. For Vercel/Netlify or a user/org Pages site, set
`base` to `/`.

## Data model

All content lives in `src/data/emotions.json` as a normalized adjacency list:

```jsonc
"nostalgia": {
  "id": "nostalgia",
  "label": "Nostalgia",
  "depth": 3,                 // structural distance from a root (NOT register)
  "tier": "Appraisal",
  "definition": "...",
  "placementLogic": "...",
  "valence": 0.1,             // -1..1   (Russell circumplex)
  "arousal": 0.3,             //  0..1
  "register": "everyday",     // everyday | literary | clinical | loanword | archaic
  "type": "emotion",          // emotion | mood | trait | disorder | appraisal | behavior
  "origin": "English (Greek roots)",
  "parentIds": ["melancholy", "fondness"],
  "childIds": ["hiraeth"]
}
```

### Authoring (do NOT edit emotions.json by hand)

`src/data/emotions.json` is **generated**. The source of truth is
`scripts/build-data.mjs`, where each word is defined once with its `parents`. The
generator then:

- derives `childIds` from `parents` (reciprocal edges can't drift out of sync),
- computes `depth` by BFS from the roots (multi-parent nodes use shortest path),
- emits the JSON with all facets.

To add a word, append one row to the `rows` array and run `npm run data` (it also
runs automatically before `dev` and `build`). Multiple parents are just a longer
`parents: [...]` — see `chagrin` (Annoyance + Disappointment) and `nostalgia`
(Melancholy + Fondness).

`depth` is structural (graph distance). `register`, `origin`, and `type` are
**independent** facets — a loanword or clinical term can live at any depth, and a
deep node can be a common word. The membership rule for inclusion is the
**Affective Dependency Test**: a word belongs only if its primary meaning is
inextricably rooted in a specific affective state. `type`
(`emotion | mood | trait | appraisal | behavior | disorder`) records how it relates
to that root, so the UI can filter to felt emotions only, or surface traits and
behaviors for writers and clinicians.

## Stack

React 18 · Vite · @xyflow/react (React Flow) · dagre
