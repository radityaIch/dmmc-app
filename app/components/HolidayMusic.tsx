"use client";

import { createContext, useCallback, useEffect, useRef, useState } from "react";
import styles from "../holiday.module.css";

export const PauseThemeForVideo = createContext<() => () => void>(() => () => {});

export function HolidayMusic({ children }: { children: React.ReactNode }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState(false);

  const play = useCallback(() => {
    return audio.current?.play().catch((err: unknown) => {
      if (!(err instanceof DOMException && ["NotAllowedError", "AbortError"].includes(err.name))) {
        setError(true);
      }
    });
  }, []);

  useEffect(() => {
    const player = audio.current;
    if (!player) return;
    player.volume = 0.35;
    try {
      if (sessionStorage.getItem("dmmc-theme-stopped")) return;
    } catch { /* Playback also works without storage. */ }
    void play();
    return () => player.pause();
  }, [play]);

  const pauseForVideo = useCallback(() => {
    const player = audio.current;
    const wasPlaying = player && !player.paused;
    player?.pause();
    return () => { if (wasPlaying && audio.current) void play(); };
  }, [play]);

  function toggle() {
    const player = audio.current;
    if (!player) return;
    const stop = !player.paused;
    try {
      if (stop) sessionStorage.setItem("dmmc-theme-stopped", "1");
      else sessionStorage.removeItem("dmmc-theme-stopped");
    } catch { /* Optional preference. */ }
    if (stop) {
      player.pause();
      player.currentTime = 0;
    } else void play();
  }

  return (
    <PauseThemeForVideo.Provider value={pauseForVideo}>
      {children}
      <div className={styles.player}>
        <audio ref={audio} src="/assets/music/ジングルベル.mp3" preload="none" loop
          onPlaying={() => { setPlaying(true); setError(false); }} onPause={() => setPlaying(false)}
          onError={() => setError(true)} />
        {error && <p role="status">Music is unavailable. Press Play to retry.</p>}
        <button type="button" onClick={toggle} aria-label={`${playing ? "Stop" : "Play"} the holiday theme`}>
          <span aria-hidden="true">{playing ? "■" : "▶"}</span>
          {playing ? "Stop" : "Play"} · Jingle Bell
        </button>
      </div>
    </PauseThemeForVideo.Provider>
  );
}
