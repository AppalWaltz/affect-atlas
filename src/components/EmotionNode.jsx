import { Handle, Position } from "@xyflow/react";
import { affectColor } from "../hooks/useGraph";

export default function EmotionNode({ data }) {
  const { node, role } = data; // focus | path | child | sibling
  const accent = affectColor(node);
  return (
    <div className={`emotion-node ${role}`} style={{ "--accent": accent }}>
      <Handle type="target" position={Position.Top} />
      <div className="en-tier">{node.tier} · d{node.depth}</div>
      <div className="en-label">{node.label}</div>
      <div className="en-meta">
        <span className="en-dot" style={{ background: accent }} />
        {node.register}{node.type !== "emotion" ? ` · ${node.type}` : ""}
      </div>
      <Handle type="source" position={Position.Bottom} />
    </div>
  );
}
