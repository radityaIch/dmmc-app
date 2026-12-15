"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import styles from "../holiday.module.css";

const flakes = Array.from({ length: 68 }, (_, i) => ({
  x: ((i * 73) % 101) / 101,
  y: ((i * 47) % 109) / 109,
  radius: 0.8 + (i % 4) * 0.45,
  speed: 0.12 + (i % 5) * 0.035,
}));

export function SnowGlobe() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [shake, setShake] = useState(0);

  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    const start = performance.now();
    function paint(now: number) {
      if (!ctx) return;
      const t = reduce.matches ? 1 : Math.min((now - start) / 4000, 1);
      const settle = 1 - (1 - t) ** 2;
      ctx.clearRect(0, 0, 500, 500);
      ctx.fillStyle = "#fff9e6";
      for (const flake of flakes) {
        const x =
          flake.x * 500 +
          Math.sin(t * 7 + flake.y * 12) * (1 - t) * (shake ? 36 : 12);
        const y =
          ((flake.y + settle * flake.speed * (shake ? 2 : 1)) % 1) * 500;
        ctx.beginPath();
        ctx.arc(x, y, flake.radius, 0, 2 * Math.PI);
        ctx.fill();
      }
      if (t < 1) frame = requestAnimationFrame(paint);
    }
    paint(start);
    return () => cancelAnimationFrame(frame);
  }, [shake]);

  return (
    <button
      type="button"
      className={styles.globe}
      onClick={() => setShake((n) => n + 1)}
      aria-label="Shake the snow globe"
      title="Shake the snow globe"
    >
      <span
        key={shake}
        className={`${styles.glass} ${shake ? styles.shaken : ""}`}
      >
        <Image
          src="/assets/images/chara.png"
          alt=""
          width={602}
          height={647}
          priority
          sizes="(max-width: 700px) 72vw, 340px"
        />
        <canvas ref={canvas} width={500} height={500} aria-hidden="true" />
      </span>
      <span className={styles.base}>
        DMMC <b>✧</b> DENPASAR
      </span>
    </button>
  );
}
