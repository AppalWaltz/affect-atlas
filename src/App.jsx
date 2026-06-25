import { useState, useCallback } from "react";
import EmotionGraph from "./components/EmotionGraph";
import Sidebar from "./components/Sidebar";
import { getNode, meta, nextTrail } from "./hooks/useGraph";

export default function App() {
  const [trail, setTrail] = useState(["anger"]);
  const focusId = trail[trail.length - 1];
  const activeRoot = trail[0];

  const onFocus = useCallback((id) => {
    setTrail((t) => nextTrail(t, id));
  }, []);

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">◷</span>
          <span className="brand-name">Affect Atlas</span>
          <span className="brand-sub">a directed-acyclic map of feeling</span>
        </div>
        <nav className="roots">
          {meta.rootNodes.map((r) => {
            const n = getNode(r);
            return (
              <button
                key={r}
                className={`root-btn ${activeRoot === r ? "active" : ""}`}
                onClick={() => onFocus(r)}
              >
                {n ? n.label : r}
              </button>
            );
          })}
        </nav>
      </header>

      <div className="breadcrumbs">
        {trail.map((id, i) => {
          const n = getNode(id);
          return (
            <span key={id} className="crumb-wrap">
              <button
                className={`crumb ${id === focusId ? "current" : ""}`}
                onClick={() => onFocus(id)}
              >
                {n ? n.label : id}
              </button>
              {i < trail.length - 1 && <span className="crumb-sep">›</span>}
            </span>
          );
        })}
      </div>

      <main className="stage">
        <EmotionGraph key={trail.join(">")} trail={trail} onFocus={onFocus} />
        <Sidebar focusId={focusId} onFocus={onFocus} />
      </main>
    </div>
  );
}
