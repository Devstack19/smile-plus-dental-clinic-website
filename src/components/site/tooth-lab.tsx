"use client";
import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "@/components/ui/icons";
import { fill, type Messages } from "@/i18n";
import type { Lab, SceneId } from "@/components/three/lab-scene";

export const SCENES: SceneId[] = ["anatomy", "canal", "crown", "implant"];
/** The still that best stands for each model. */
export const STILL: Record<SceneId, number> = { anatomy: 1, canal: 2, crown: 1, implant: 0 };
type Place = Record<string, HTMLButtonElement | null>;

/** A model the visitor can turn and open step by step. The 3D code loads only when the model comes near the screen; until then, and wherever 3D is not available, pictures of the same steps are shown. */
export function ToothLab({ m, scene, first = 0, tabs, compact, onDark = true }: { m: Messages; scene: SceneId; first?: number; tabs?: boolean; compact?: boolean; onDark?: boolean }) {
  const x = m.x.lab, uid = useId();
  const [id, setId] = useState(scene), [step, setStep] = useState(first), [spot, setSpot] = useState(""), [given, setGiven] = useState(scene);
  const [state, setState] = useState<"idle" | "wait" | "ready" | "flat" | "ask">("idle"), [drawn, setDrawn] = useState<string[]>([]);
  if (given !== scene) { setGiven(scene); setId(scene); setStep(first); setSpot(""); }
  const box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), lab = useRef<Lab | null>(null), dots = useRef<Place>({}), now = useRef({ step, drawn });
  const info = x.scenes[id], spots = x.spots as Record<string, { t: string; d: string }>;
  useEffect(() => { now.current = { step, drawn }; lab.current?.setStep(step); });

  useEffect(() => {
    const slow = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    const io = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; io.disconnect(); setState((s) => (s === "idle" ? (slow ? "ask" : "wait") : s)); }, { rootMargin: "350px" });
    io.observe(box.current!); return () => io.disconnect();
  }, []);
  const go = state === "wait" || state === "ready";
  useEffect(() => {
    if (!go) return;
    let dead = false, mine: Lab | null = null; const c = canvas.current!, shown = new Set<string>();
    import("@/components/three/lab-scene").then((mod) => mod.mountLab(c, id, { step: now.current.step, place(k, px, py, on) {
      const el = dots.current[k]; if (el) { el.style.transform = `translate3d(${px}px,${py}px,0)`; el.style.opacity = on ? "1" : "0"; el.style.pointerEvents = on ? "auto" : "none"; el.tabIndex = on ? 0 : -1; el.ariaHidden = on ? null : "true"; }
      if (on !== shown.has(k)) { if (on) shown.add(k); else shown.delete(k); setDrawn([...shown]); }
    } })).then((l) => { if (dead) return l.dispose(); mine = lab.current = l; l.setStep(now.current.step); setState("ready"); })
      .catch(() => { if (!dead) setState("flat"); });
    return () => { dead = true; lab.current = null; mine?.dispose(); };
  }, [go, id]);

  const pick = (s: SceneId) => { setId(s); setStep(0); setSpot(""); setDrawn([]); };
  const move = (n: number) => { setStep(n); setSpot(""); };
  const live = state === "ready", text = spot ? spots[spot] : info.steps[step];
  const tone = onDark ? { soft: "text-[#d3cec2]", line: "border-white/20", on: "bg-[#e3c999] text-ink", off: "text-[#f2efe8] hover:bg-white/12", chip: "border-white/25 hover:bg-white/12" } : { soft: "text-ink-soft", line: "border-rule", on: "bg-ink text-white-warm", off: "hover:bg-marble", chip: "border-[#b9b2a2] hover:bg-marble" };
  return (
    <div className={`grid items-center gap-x-12 gap-y-7 ${compact ? "" : "lg:grid-cols-[1.25fr_1fr]"}`}>
      {tabs && <div role="tablist" aria-label={x.choose} className={`col-span-full flex gap-1 overflow-x-auto border-b pb-px ${tone.line}`} onKeyDown={(e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; const n = SCENES[(SCENES.indexOf(id) + d + 4) % 4]; pick(n); document.getElementById(`${uid}-${n}`)?.focus(); }}>
        {SCENES.map((s) => <button key={s} id={`${uid}-${s}`} type="button" role="tab" aria-selected={s === id} aria-controls={`${uid}-p`} tabIndex={s === id ? 0 : -1} onClick={() => pick(s)} className={`relative min-h-12 shrink-0 px-4 py-2 text-lg transition-colors after:absolute after:inset-x-3 after:-bottom-px after:h-[3px] after:rounded-full after:bg-gold after:transition-transform after:duration-500 first:pl-0 first:after:left-0 ${s === id ? "font-semibold after:scale-x-100" : `after:scale-x-0 ${tone.soft}`}`}>{x.scenes[s].name}</button>)}</div>}
      <div ref={box} id={`${uid}-p`} role={tabs ? "tabpanel" : undefined} aria-labelledby={tabs ? `${uid}-${id}` : undefined} className="relative min-w-0">
        <div className="relative mx-auto aspect-square w-full max-w-[min(38rem,74svh)] max-sm:aspect-[1/1.02]">
          <div aria-hidden className={`absolute inset-x-[16%] bottom-[3%] h-[7%] rounded-[50%] blur-xl ${onDark ? "bg-black/60" : "bg-[#3d2b17]/25"}`} />
          <Image key={`${id}${step}`} src={`/models/${id}-${step}.webp`} alt={live ? "" : `${info.name}: ${info.steps[step].t}`} fill sizes="(min-width:1024px) 40rem, 100vw" className={`object-contain transition-opacity duration-700 ${live ? "opacity-0" : "opacity-100"}`} />
          <div role="group" tabIndex={live ? 0 : -1} aria-label={fill(x.label, { name: info.name })} className="absolute inset-0 rounded-3xl" onKeyDown={(e) => { if (e.target !== e.currentTarget) return; const d = { ArrowLeft: -0.3, ArrowRight: 0.3 }[e.key]; if (d) { e.preventDefault(); lab.current?.turn(d); } }}>
            <canvas key={id} ref={canvas} aria-hidden className={`absolute inset-0 h-full w-full cursor-grab touch-pan-y transition-opacity duration-700 active:cursor-grabbing ${live ? "opacity-100" : "opacity-0"}`} />
            {live && Object.keys(spots).filter((k) => SPOT_IDS[id].includes(k)).map((k) => (
              <button key={id + k} ref={(el) => { dots.current[k] = el; }} type="button" aria-label={spots[k].t} aria-pressed={spot === k} onClick={() => setSpot(spot === k ? "" : k)} className="group absolute left-0 top-0 -ml-[1.2rem] -mt-[1.2rem] grid size-[2.4rem] place-items-center opacity-0 transition-opacity duration-300">
                <span className={`size-4 rounded-full border-[3px] border-white shadow-[0_0_0_1.5px_#3a2a16,0_2px_8px_#0008] transition-transform duration-300 group-hover:scale-130 ${spot === k ? "scale-130 bg-[#7a5a34]" : "bg-[#c39a5f]"}`} />
                <span aria-hidden className={`pointer-events-none absolute left-full top-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-ink px-3 py-0.5 text-[.95rem] text-white transition-opacity ${spot === k ? "opacity-100" : "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"}`}>{spots[k].t}</span>
              </button>))}
          </div>
          {state === "wait" && <p role="status" className={`absolute inset-x-0 bottom-0 text-center ${tone.soft}`}>{x.loading}</p>}
          {state === "ask" && <p className="absolute inset-x-0 bottom-2 text-center"><button type="button" className="btn btn-metal" onClick={() => setState("wait")}>{x.start}</button></p>}
        </div>
        {live && <div className="mt-2 flex items-center justify-center gap-1.5">
          <button type="button" aria-label={x.left} onClick={() => lab.current?.turn(-0.5)} className={`grid size-11 place-items-center rounded-full border ${tone.chip}`}><Icon name="turnLeft" /></button>
          <button type="button" onClick={() => lab.current?.face()} className={`min-h-11 rounded-full border px-4 ${tone.chip}`}>{x.front}</button>
          <button type="button" aria-label={x.right} onClick={() => lab.current?.turn(0.5)} className={`grid size-11 place-items-center rounded-full border ${tone.chip}`}><Icon name="turnRight" /></button>
          <span className={`ml-2 max-sm:hidden ${tone.soft}`}>{x.hint}</span></div>}
        {state === "flat" && <p className={`mt-3 text-center ${tone.soft}`}>{x.flat}</p>}
      </div>
      <div className="min-w-0">
        {!compact && !tabs && <h2 className="mb-5 text-[clamp(1.9rem,3.4vw,2.7rem)]">{info.name}</h2>}
        <ol className="flex flex-wrap gap-1.5" aria-label={x.step}>{info.steps.map((s, i) => <li key={s.t}><button type="button" aria-current={i === step ? "step" : undefined} onClick={() => move(i)} className={`min-h-11 rounded-full px-4 py-1.5 text-left transition-colors duration-300 ${i === step ? `font-semibold ${tone.on}` : tone.off}`}><span className="tabular-nums">{i + 1}.</span> {s.t}</button></li>)}</ol>
        <div aria-live="polite" className="mt-6 min-h-[11.5rem]"><h3 className="text-[1.7rem]">{text.t}</h3><p className={`mt-2.5 max-w-prose text-lg ${tone.soft}`}>{text.d}</p></div>
        {live && drawn.length > 0 && <div className={`border-t pt-4 ${tone.line}`}><p className={tone.soft}>{x.points}</p><ul className="mt-2 flex flex-wrap gap-1.5">{SPOT_IDS[id].filter((k) => drawn.includes(k)).map((k) => <li key={k}><button type="button" aria-pressed={spot === k} onClick={() => setSpot(spot === k ? "" : k)} className={`min-h-10 rounded-full border px-3.5 transition-colors ${spot === k ? `border-transparent font-semibold ${tone.on}` : tone.chip}`}>{spots[k].t}</button></li>)}</ul></div>}
        <p className={`mt-5 text-[.98rem] leading-relaxed ${tone.soft}`}>{x.note}</p>
      </div>
    </div>
  );
}
const SPOT_IDS: Record<SceneId, string[]> = {
  anatomy: ["crown", "root", "enamel", "dentine", "pulp", "canal", "gum", "ligament", "bone"], canal: ["sore", "opening", "cleaned", "gutta", "core", "cap"],
  crown: ["prepared", "cap", "margin"], implant: ["icrown", "abutment", "screw", "ibone"],
};
