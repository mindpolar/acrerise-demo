"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { asset } from "@/shared/asset";
import { Dialog } from "./Dialog";
import { PICTURES } from "./pictures";

export function Viewer({ picture, onClose }: { picture: string | null; onClose: () => void }) {
  return (
    <Dialog open={!!picture} onClose={onClose} label="Pictures" className="d1-viewer">
      {picture && <Track first={PICTURES.findIndex((p) => p.id === picture)} onClose={onClose} />}
    </Dialog>
  );
}

/** Pictures side by side: swipe them, use the arrows, or the arrow keys. */
function Track({ first, onClose }: { first: number; onClose: () => void }) {
  const track = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(Math.max(0, first));

  useEffect(() => {
    const t = track.current!;
    t.scrollTo({ left: t.clientWidth * Math.max(0, first), behavior: "instant" });
  }, [first]);

  const go = (i: number) => {
    const t = track.current!;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    t.scrollTo({ left: t.clientWidth * Math.min(PICTURES.length - 1, Math.max(0, i)), behavior: calm ? "instant" : "smooth" });
  };
  const p = PICTURES[at];
  return (
    <div
      className="d1-viewer-in"
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") { e.preventDefault(); go(at + 1); }
        if (e.key === "ArrowLeft") { e.preventDefault(); go(at - 1); }
      }}
    >
      <div
        className="d1-track"
        ref={track}
        tabIndex={-1}
        onScroll={(e) => setAt(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
      >
        {PICTURES.map((q, i) => (
          <div key={q.id} className="d1-slide">
            {Math.abs(i - at) < 2 && <Image src={asset(`/demo-1/pictures/${q.id}.webp`)} alt={q.alt} fill sizes="100vw" />}
          </div>
        ))}
      </div>
      <div className="d1-viewer-bar">
        <p aria-live="polite"><strong>{p.title}</strong> {p.line} <span>Artist&rsquo;s impression.</span></p>
        <div>
          <button type="button" onClick={() => go(at - 1)} disabled={at === 0}>Previous</button>
          <button type="button" onClick={() => go(at + 1)} disabled={at === PICTURES.length - 1}>Next</button>
          <button type="button" onClick={onClose} autoFocus>Close</button>
        </div>
      </div>
    </div>
  );
}
