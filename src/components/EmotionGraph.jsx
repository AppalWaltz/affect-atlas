import { useMemo, useCallback } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  useNodesState,
  useEdgesState,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { getLayoutedElements } from "../graph/layout";
import { useVisibleGraph } from "../hooks/useGraph";
import EmotionNode from "./EmotionNode";

const nodeTypes = { emotion: EmotionNode };

// NOTE: the parent passes key={trail.join(">")}, so this component remounts on
// every navigation. That makes useNodesState re-initialize from the fresh layout
// and lets `fitView` re-frame the new subgraph. (The earlier bug was putting the
// key on <ReactFlow> while state lived here, so the state never reset.)
export default function EmotionGraph({ trail, onFocus }) {
  const { rfNodes, rfEdges } = useVisibleGraph(trail);
  const layouted = useMemo(
    () => getLayoutedElements(rfNodes, rfEdges, "TB"),
    [rfNodes, rfEdges]
  );

  const [nodes, , onNodesChange] = useNodesState(layouted.nodes);
  const [edges, , onEdgesChange] = useEdgesState(layouted.edges);

  const onNodeClick = useCallback(
    (_e, n) => onFocus(n.id),
    [onFocus]
  );

  return (
    <div className="graph-canvas">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={onNodeClick}
        fitView
        fitViewOptions={{ padding: 0.28 }}
        minZoom={0.3}
        maxZoom={1.6}
        proOptions={{ hideAttribution: true }}
      >
        <Background color="var(--rule)" gap={22} size={1} />
        <Controls showInteractive={false} />
      </ReactFlow>
    </div>
  );
}
