import { useMemo } from "react";
import data from "../data/emotions.json";
import { computeVisible, nextTrail as _nextTrail, lineageOf as _lineageOf } from "../graph/select";

export const nodes = data.nodes;
export const meta = data.metadata;

export function getNode(id) {
  return data.nodes[id] || null;
}

export const nextTrail = (trail, id) => _nextTrail(nodes, trail, id);
export const lineageOf = (id) => _lineageOf(nodes, id);

// Map valence/arousal to a hue. Negative -> cool/violet, positive -> warm/amber;
// higher arousal -> more saturated. Makes the graph double as an affect map.
export function affectColor(node) {
  const v = node.valence ?? 0;
  const a = node.arousal ?? 0.5;
  const hue = 250 - (v + 1) * 90;
  const sat = 35 + a * 40;
  const light = 58 - a * 8;
  return `hsl(${hue.toFixed(0)} ${sat.toFixed(0)}% ${light.toFixed(0)}%)`;
}

export function useVisibleGraph(trail) {
  return useMemo(() => computeVisible(nodes, trail), [trail]);
}
