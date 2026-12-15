"use client";

import { useContext, useEffect, useRef, useState } from "react";
import { PauseThemeForVideo } from "./HolidayMusic";
import styles from "../holiday.module.css";

const tracks = [
  { title: "ジングルベル", video: "BaGWUC1u8PM", lang: "ja" },
  { title: "不思議の国のクリスマス", video: "5GM8OC_sIwo", lang: "ja" },
  { title: "Shikairo Days", video: "bpdgCJMY3Ws", lang: "en" },
  { title: "Psylent Crazy Night", video: "wIFs4EUjytY", lang: "en" },
  { title: "JINGLE DEATH", video: "PFjk2mR3UUc", lang: "en" },
  { title: "Flowers & Snow & Drum'nBass", video: "KL3z-VFNNa8", lang: "ja" },
];

export function ChristmasTrackList() {
  const [selected, setSelected] = useState<(typeof tracks)[number] | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const pauseForVideo = useContext(PauseThemeForVideo);
  const resume = useRef<(() => void) | null>(null);

  function close() {
    dialog.current?.close();
    setSelected(null);
    resume.current?.();
    resume.current = null;
  }

  useEffect(() => () => resume.current?.(), []);

  return (
    <>
      <ol>
        {tracks.map((track, index) => (
          <li key={track.video}>
            <button type="button" aria-haspopup="dialog" aria-label={`Play ${track.title}`} onClick={() => {
              resume.current = pauseForVideo();
              setSelected(track);
              dialog.current?.showModal();
            }}>
              <small>0{index + 1}</small><strong lang={track.lang}>{track.title}</strong><span aria-hidden="true">▶</span>
            </button>
          </li>
        ))}
      </ol>
      <dialog ref={dialog} className={styles.videoDialog} aria-labelledby="track-title"
        onCancel={event => { event.preventDefault(); close(); }}
        onClick={event => { if (event.target === dialog.current) close(); }}>
        <div>
          <header>
            <h3 id="track-title" lang={selected?.lang}>{selected?.title}</h3>
            <button type="button" onClick={close}>Close</button>
          </header>
          {selected && <>
            <iframe key={selected.video} title={`Play ${selected.title} on YouTube`}
              src={`https://www.youtube-nocookie.com/embed/${selected.video}?autoplay=1&playsinline=1`}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin" />
            <a href={`https://www.youtube.com/watch?v=${selected.video}`} target="_blank" rel="noreferrer">Watch on YouTube ↗</a>
          </>}
        </div>
      </dialog>
    </>
  );
}
