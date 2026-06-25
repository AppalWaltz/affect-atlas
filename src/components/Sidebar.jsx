import { getNode, affectColor } from "../hooks/useGraph";

function Chip({ label, value, accent }) {
  return (
    <div className="chip">
      <span className="chip-key">{label}</span>
      <span className="chip-val" style={accent ? { color: accent } : undefined}>
        {value}
      </span>
    </div>
  );
}

export default function Sidebar({ focusId, onFocus }) {
  const node = getNode(focusId);
  if (!node) return null;
  const accent = affectColor(node);

  return (
    <aside className="sidebar">
      <div className="sb-eyebrow" style={{ color: accent }}>
        {node.tier} · depth {node.depth}
      </div>
      <h1 className="sb-title">{node.label}</h1>
      <p className="sb-def">{node.definition}</p>

      <div className="sb-section-label">Why it sits here</div>
      <p className="sb-logic">{node.placementLogic}</p>

      <div className="sb-facets">
        <Chip label="valence" value={node.valence?.toFixed(2)} accent={accent} />
        <Chip label="arousal" value={node.arousal?.toFixed(2)} accent={accent} />
        <Chip label="register" value={node.register} />
        <Chip label="type" value={node.type} />
        <Chip label="origin" value={node.origin} />
      </div>

      {node.parentIds.length > 0 && (
        <div className="sb-rel">
          <div className="sb-section-label">
            Derived from{node.parentIds.length > 1 ? " (hybrid)" : ""}
          </div>
          <div className="sb-links">
            {node.parentIds.map((p) => {
              const pn = getNode(p);
              return (
                <button key={p} className="link-pill" onClick={() => onFocus(p)}>
                  ↑ {pn ? pn.label : p}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {node.childIds.length > 0 && (
        <div className="sb-rel">
          <div className="sb-section-label">Specializations</div>
          <div className="sb-links">
            {node.childIds.map((c) => {
              const cn = getNode(c);
              return (
                <button key={c} className="link-pill down" onClick={() => onFocus(c)}>
                  ↓ {cn ? cn.label : c}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </aside>
  );
}
