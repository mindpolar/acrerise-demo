"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { asset } from "@/shared/asset";
import { FLOOR_COUNT, HOMES, type HomeId, type Room } from "@/shared/building";
import { AMENITIES, DEMO, PLACES, type PlaceId } from "@/shared/content";
import type { Beat, DrawingScene } from "../_scene/scene";
import { PlanDrawing } from "./PlanDrawing";
import { Viewer } from "./Viewer";

/** When each beat runs, in screens: where its section's top is at the start, and its bottom at the end. */
const BEATS: { beat: Beat; section: string; from: number; to: number }[] = [
  { beat: "rise", section: "rise", from: 0.95, to: 1 },
  { beat: "tower", section: "tower", from: 0.8, to: 1.3 },
  { beat: "real", section: "real", from: 0.6, to: 1.35 },
  { beat: "city", section: "around", from: 0.8, to: 1.7 },
  { beat: "world", section: "model", from: 0.8, to: 1.35 },
];
const STEPS = ["top", "rise", "home", "tower", "real", "around", "model"];

/** Pictures pinned to the tower. Offsets in pixels from the spot, on wide and on narrow screens. */
const PINS: { id: string; name: string; picture: string; at: string; tall: string }[] = [
  { id: "terrace", name: "Roof terrace", picture: "terrace", at: "250,-6", tall: "118,56" },
  { id: "home", name: "Your home", picture: "a-living", at: "270,10", tall: "122,20" },
  { id: "sky-garden", name: "Sky garden", picture: "sky-garden", at: "-250,20", tall: "-112,10" },
  { id: "lobby", name: "Lobby", picture: "lobby", at: "290,-40", tall: "118,-20" },
  { id: "pool", name: "Garden pool", picture: "pool", at: "-330,-60", tall: "-116,-40" },
];
/** Rooms with a painted view, reached by walking in. */
const VIEWS: Record<HomeId, Record<string, string>> = {
  A: { living: "a-living", main: "a-main" },
  B: {},
};
/** Tags left out on small screens; tapping the floor still opens these rooms. */
const SMALL_ROOMS = ["foyer", "bath", "passage", "ensuite"];

const size = ({ rects: [r, more] }: Room) =>
  more ? null : `${(r.u1 - r.u0).toFixed(1)} by ${(r.v1 - r.v0).toFixed(1)} m`;

export function Story() {
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<DrawingScene | null>(null);
  const tags = useRef(new Map<string, HTMLElement>());
  const leads = useRef(new Map<string, SVGLineElement>());
  const [home, setHome] = useState<HomeId>("A");
  const [roomId, setRoomId] = useState<string | null>(null);
  const [inside, setInside] = useState(false);
  const [place, setPlace] = useState<PlaceId | null>(null);
  const [step, setStep] = useState("top");
  const [failed, setFailed] = useState(false);
  const [picture, setPicture] = useState<string | null>(null);
  const goal = useRef<string | null>(null);
  const rooms = HOMES[home].rooms;

  const tag = useCallback((key: string) => (el: HTMLElement | null) => {
    if (el) tags.current.set(key, el);
    else tags.current.delete(key);
  }, []);
  const lead = useCallback((key: string) => (el: SVGLineElement | null) => {
    if (el) leads.current.set(key, el);
    else leads.current.delete(key);
  }, []);

  useEffect(() => {
    let gone = false;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const off = new AbortController();
    const read = () => {
      const vh = innerHeight;
      for (const b of BEATS) {
        const r = document.getElementById(b.section)!.getBoundingClientRect();
        scene.current?.setBeat(b.beat, (b.from * vh - r.top) / (r.height + (b.from - b.to) * vh));
      }
      let current = "top";
      for (const id of STEPS) if (document.getElementById(id)!.getBoundingClientRect().top < vh * 0.35) current = id;
      setStep(current);
    };
    const start = async () => {
      try {
        await document.fonts.ready;
        const { DrawingScene } = await import("../_scene/scene");
        if (gone || !stage.current || !canvas.current) return;
        scene.current = new DrawingScene({
          canvas: canvas.current,
          stage: stage.current,
          still,
          labels: () => tags.current,
          lead: (key) => leads.current.get(key) ?? null,
          onPick: (id) => setRoomId((was) => (was === id ? null : id)),
          onArrive: () => setPicture(goal.current),
        });
        read();
      } catch (e) {
        console.error(e);
        if (!gone) setFailed(true);
      }
    };
    // The drawing is on screen first; the model is fetched once the page is idle.
    const idle = "requestIdleCallback" in window ? requestIdleCallback(start, { timeout: 1200 }) : 0;
    if (!idle) void start();
    addEventListener("scroll", read, { passive: true, signal: off.signal });
    addEventListener("resize", read, { signal: off.signal });
    read();
    return () => {
      gone = true;
      if (idle) cancelIdleCallback(idle);
      off.abort();
      scene.current?.dispose();
      scene.current = null;
    };
  }, []);

  useEffect(() => scene.current?.setHome(home), [home]);
  useEffect(() => scene.current?.setRoom(roomId, inside), [roomId, inside, home]);
  useEffect(() => scene.current?.setPlace(place), [place]);

  const closePicture = useCallback(() => {
    setPicture(null);
    setInside(false);
  }, []);
  const walkIn = (id: string) => {
    goal.current = id;
    setInside(true);
  };

  return (
    <div className="d1-story" data-failed={failed}>
      <div className="d1-stage" ref={stage}>
        <canvas ref={canvas} aria-hidden="true" />
        <div className="d1-flat">
          <h1 data-title>See it before <br className="d1-narrow" />it stands.</h1>
          <PlanDrawing home={home} selected={roomId} onSelect={() => {}} />
          <p>{DEMO.name} is a tower of homes drawn for {DEMO.city}. Scroll, and the drawing becomes the building.</p>
        </div>
        <div className="d1-photo" aria-hidden={step !== "real"}>
          <picture>
            <source media="(max-aspect-ratio: 1/1)" srcSet={asset("/demo-1/tower-tall.webp")} />
            <img src={asset("/demo-1/tower-wide.webp")} alt="Artist's impression of the tower in morning light, with its garden and pool." loading="lazy" decoding="async" />
          </picture>
        </div>

        <svg className="d1-leads" aria-hidden="true">
          {rooms.map((r) => <line key={`${home}${r.id}`} ref={lead(`room:${r.id}`)} />)}
          {PINS.map((p) => <line key={p.id} ref={lead(`tower:${p.id}`)} />)}
          {PLACES.map((p) => <line key={p.id} ref={lead(`place:${p.id}`)} data-on={place === p.id} />)}
          <line ref={lead("name:tower")} />
        </svg>
        <div className="d1-tags">
          {rooms.map((r) => {
            const on = roomId === r.id;
            const view = VIEWS[home][r.id];
            return (
              <div key={`${home}${r.id}`} ref={tag(`room:${r.id}`)} className="d1-tag" data-on={on} data-hall={r.id === "passage"} data-small={SMALL_ROOMS.includes(r.id)} data-at={on ? "0,-150" : "0,-46"} data-at-tall={on ? "0,170" : "0,-34"}>
                <button type="button" aria-expanded={on} onClick={() => setRoomId(on ? null : r.id)}>{r.name}</button>
                {on && (
                  <div className="d1-card">
                    <p>{size(r) && <b>{size(r)}</b>} {r.note}</p>
                    {view && <button type="button" className="d1-more" onClick={() => walkIn(view)}>Step inside</button>}
                    <button type="button" className="d1-more" onClick={() => setRoomId(null)}>Back to the whole home</button>
                  </div>
                )}
              </div>
            );
          })}
          {PINS.map((p) => (
            <button key={p.id} type="button" ref={tag(`tower:${p.id}`)} className="d1-pin" data-at={p.at} data-at-tall={p.tall} onClick={() => setPicture(p.picture)}>
              <Image src={asset(`/demo-1/pictures/${p.picture}-s.webp`)} alt="" width={168} height={112} />
              <span>{p.name}</span>
            </button>
          ))}
          {PLACES.map((p) => {
            const on = place === p.id;
            return (
              <div key={p.id} ref={tag(`place:${p.id}`)} className="d1-tag" data-on={on} data-at={on ? "0,-90" : "0,-34"} data-at-tall={on ? "0,-84" : "0,-28"}>
                <button type="button" aria-expanded={on} onClick={() => setPlace(on ? null : p.id)}>{on ? p.kind : p.short}</button>
                {on && <div className="d1-card"><p><b>Such as {p.example}.</b> {p.line}</p></div>}
              </div>
            );
          })}
          <div ref={tag("name:tower")} className="d1-tag d1-tag-name" data-at="0,-34" data-at-tall="0,-28"><span>{DEMO.name}</span></div>
        </div>

        <div className="d1-dock" data-show={["home", "tower", "around", "model"].includes(step)}>
          {step === "home" && !roomId && (
            <div className="d1-switch" role="group" aria-label="Choose a home">
              {(["A", "B"] as const).map((id) => (
                <button key={id} type="button" aria-pressed={home === id} onClick={() => { setHome(id); setRoomId(null); setInside(false); }}>{HOMES[id].name}</button>
              ))}
            </div>
          )}
          <p>
            {step === "home" && (roomId ? "Drag to turn" : "Tap a room, or drag to turn")}
            {step === "tower" && "Tap a picture to open it"}
            {step === "around" && `Tap a place to draw the way there. ${DEMO.mapNote}`}
            {step === "model" && "The whole township. Drag to look around"}
          </p>
        </div>
      </div>

      {/* The scroll. The same story in plain words, for screen readers, search engines and browsers without 3D. */}
      <div className="d1-chapters">
        <section id="top" style={{ height: "100svh" }} />
        <section id="rise" style={{ height: "200svh" }}>
          <div className="d1-words">
            <h2>Every wall starts as a line.</h2>
            <p>The floor plan of a home stands up into a furnished model, at the same scale.</p>
          </div>
        </section>
        <section id="home" style={{ height: "150svh" }}>
          <div className="d1-words">
            <h2>Two homes, room by room</h2>
            {Object.values(HOMES).map((h) => (
              <div key={h.id}>
                <h3>{h.name}</h3>
                <p>{h.summary}</p>
                <ul>{h.rooms.map((r) => <li key={r.id}>{r.name}{size(r) && `, ${size(r)}`}. {r.note}</li>)}</ul>
              </div>
            ))}
          </div>
        </section>
        <section id="tower" style={{ height: "230svh" }}>
          <div className="d1-words">
            <h2>Every home is a corner.</h2>
            <p>{FLOOR_COUNT} floors with four homes on each. Halfway up, a whole floor stays open as a garden.</p>
            <ul>{AMENITIES.map((a) => <li key={a.id}>{a.name}. {a.line}</li>)}</ul>
          </div>
        </section>
        <section id="real" style={{ height: "190svh" }} />
        <section id="around" style={{ height: "240svh" }}>
          <div className="d1-words">
            <h2>Around the tower in {DEMO.city}</h2>
            <ul>{PLACES.map((p) => <li key={p.id}>{p.kind}, such as {p.example}. {p.line}</li>)}</ul>
            <p>{DEMO.mapNote}</p>
          </div>
        </section>
        <section id="model" style={{ height: "260svh" }}>
          <div className="d1-words">
            <h2>The whole township</h2>
            <p>Homes, streets, a riverside and a park with a big wheel, all in one world you can turn.</p>
          </div>
        </section>
      </div>
      <Viewer picture={picture} onClose={closePicture} />
    </div>
  );
}
