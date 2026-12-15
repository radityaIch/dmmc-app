"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import styles from "./snowfall.module.css";

// Fixed starting positions keep the server render and first client frame in sync.
const flakes = Array.from({ length: 36 }, (_, i) => ({
  left: `${(i * 61 + 3) % 100}%`,
  width: 2 + (i % 4),
  opacity: 0.38 + (i % 5) * 0.1,
  animationDuration: `${10 + ((i * 3) % 13)}s`,
  animationDelay: `${-((i * 7.31) % 23)}s`,
  "--drift": `${(i % 2 ? 1 : -1) * (10 + (i % 7) * 4)}px`,
}) satisfies CSSProperties & { "--drift": string });

export function Snowfall() {
  const layer = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function syncVisibility() {
      layer.current?.toggleAttribute("data-paused", document.hidden);
    }
    syncVisibility();
    document.addEventListener("visibilitychange", syncVisibility);
    return () => document.removeEventListener("visibilitychange", syncVisibility);
  }, []);

  return (
    <div ref={layer} className={styles.layer} aria-hidden="true">
      {flakes.map((style, i) => <i key={i} style={style} />)}
    </div>
  );
}
