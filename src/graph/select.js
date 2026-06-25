// Pure view-layer logic. No React, no rendering — just (graph, selection path) ->
// what should be on screen. Kept framework-free so it can be unit-tested and reused
// by any view (graph canvas, Miller columns, affect map). The data model never
// knows about display state; visibility is derived here at render time.

// Lineage from a node up to a root. For multi-parent (DAG) nodes, defaults to the
// first parent — callers that know the navigated parent should build the trail
// themselves via nextTrail, which preserves the path the user actually took.
export function lineageOf(nodes, id) {
  const path = [id];
  const seen = new Set([id]);
  let cur = nodes[id];
  while (cur && cur.parentIds.length) {
    const p = cur.parentIds[0];
    if (seen.has(p)) break;
    path.unshift(p);
    seen.add(p);
    cur = nodes[p];
  }
  return path;
}

// Given the current trail (root -> ... -> focus) and a clicked node, return the
// next trail. Handles: climbing to an ancestor, descending to a child, jumping to
// a sibling branch, switching roots, and jumping to an alternate lineage.
export function nextTrail(nodes, trail, id) {
  if (!nodes[id]) return trail;

  // already on the trail -> climb back up to it
  const idx = trail.indexOf(id);
  if (idx !== -1) return trail.slice(0, idx + 1);

  // a parent is on the trail -> descend (or sibling-jump) from that parent
  const parentOnTrail = nodes[id].parentIds.find((p) => trail.includes(p));
  if (parentOnTrail) {
    const pIdx = trail.indexOf(parentOnTrail);
    return [...trail.slice(0, pIdx + 1), id];
  }

  // otherwise (root button, alternate-parent jump) -> fresh lineage
  return lineageOf(nodes, id);
}

// The visible subgraph for a trail, per the disclosure policy:
//   - the active root
//   - ALL of the root's children (full level-2 fan)
//   - the thread (trail) from root down to the focus
//   - ALL of the focus's children (the next options)
// Returns React Flow-shaped nodes/edges with positions left at 0,0 for the layout
// engine to place.
export function computeVisible(nodes, trail) {
  const focusId = trail[trail.length - 1];
  const root = nodes[trail[0]];
  const focus = nodes[focusId];
  if (!root || !focus) return { rfNodes: [], rfEdges: [] };

  const visible = new Set([root.id]);
  root.childIds.forEach((c) => visible.add(c)); // full level-2 fan
  trail.forEach((t) => visible.add(t)); // the thread
  focus.childIds.forEach((c) => visible.add(c)); // frontier fan

  const roleOf = (id) => {
    if (id === focusId) return "focus";
    if (focus.childIds.includes(id)) return "child";
    if (trail.includes(id)) return "path";
    return "sibling";
  };

  const rfNodes = [...visible].map((id) => ({
    id,
    type: "emotion",
    position: { x: 0, y: 0 },
    data: { node: nodes[id], role: roleOf(id) },
  }));

  const rfEdges = [];
  for (const id of visible) {
    for (const p of nodes[id].parentIds) {
      if (!visible.has(p)) continue;
      const consecutiveOnTrail =
        trail.includes(p) &&
        trail.includes(id) &&
        trail.indexOf(id) === trail.indexOf(p) + 1;
      rfEdges.push({
        id: `${p}-${id}`,
        source: p,
        target: id,
        type: "smoothstep",
        animated: consecutiveOnTrail, // the active thread is animated
      });
    }
  }
  return { rfNodes, rfEdges };
}
