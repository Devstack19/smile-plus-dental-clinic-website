"use client";
import { useRef, useState } from "react";
import { Icon } from "@/components/ui/icons";
import { fill, type Messages } from "@/i18n";
export type Shot = { id: string; src: string; alt: string; caption: string; note?: string; marble?: boolean };

/** Full-screen viewer with zoom and drag, for photographs and certificates. Children are the buttons that open it. */
export function Lightbox({ m, shots, render, className }: { m: Messages; shots: Shot[]; className?: string; render: "grid" | "tour" | "single" }) {
  const v = m.x.view, d = useRef<HTMLDialogElement>(null), [at, setAt] = useState(0), [z, setZ] = useState(1), [p, setP] = useState({ x: 0, y: 0 }), drag = useRef<{ x: number; y: number } | null>(null), [held, hold] = useState(false);
  const show = (i: number) => { setAt((i + shots.length) % shots.length); zoom(1); };
  const zoom = (n: number) => { const k = Math.min(5, Math.max(1, n)); setZ(k); if (k === 1) setP({ x: 0, y: 0 }); };
  const s = shots[at]; if (!s) return null;
  const many = shots.length > 1;
  const pic = (x: Shot, c = "") => <span className={`relative block overflow-hidden rounded-3xl ${x.marble ? "marble border border-rule p-[13%]" : ""}`}><img src={x.src} alt={x.alt} loading="lazy" className={`w-full transition-transform duration-[1.1s] ease-[var(--ease-settle)] group-hover:scale-[1.035] ${x.marble ? "drop-shadow-[8px_14px_12px_rgba(61,43,23,.35)]" : ""} ${c}`} /><span className="absolute bottom-4 right-4 grid size-11 place-items-center rounded-full bg-ink/80 text-white opacity-90 transition-transform duration-300 group-hover:scale-110"><Icon name="zoom" /></span></span>;
  const open = (i: number) => { show(i); d.current?.showModal(); };
  const thumb = (x: Shot, i: number, c?: string) => <figure key={x.id} className="mb-10 break-inside-avoid"><button type="button" aria-label={fill(v.open, { name: x.caption })} onClick={() => open(i)} className="group block w-full text-left" data-fx={i ? "mask" : undefined}>{pic(x, c)}</button><figcaption className="mt-3 flex flex-wrap justify-between gap-x-4"><span className="text-lg font-semibold">{x.caption}</span>{x.note && <span className="text-ink-soft">{x.note}</span>}</figcaption></figure>;
  return <div className={className}>
    {render === "grid" && <div className="columns-1 gap-8 sm:columns-2">{shots.map((x, i) => thumb(x, i))}</div>}
    {render === "single" && thumb(shots[0], 0)}
    {render === "tour" && <div>{thumb(s, at, "aspect-[16/10] object-cover")}<div className="-mt-5 flex items-center gap-3"><button type="button" className="btn btn-line !px-4" aria-label={v.prev} onClick={() => show(at - 1)}><Icon name="left" /></button><button type="button" className="btn btn-line !px-4" aria-label={v.next} onClick={() => show(at + 1)}><Icon name="right" /></button><p aria-live="polite" className="text-ink-soft">{fill(v.of, { a: at + 1, b: shots.length })}</p></div></div>}
    <dialog ref={d} aria-label={s.caption} onClose={() => zoom(1)} onKeyDown={(e) => { if (e.key === "ArrowRight" && many) show(at + 1); if (e.key === "ArrowLeft" && many) show(at - 1); if (e.key === "+" || e.key === "=") zoom(z + 0.5); if (e.key === "-") zoom(z - 0.5); }} className="viewer m-0 h-dvh max-h-none w-full max-w-none bg-[#171b19] text-white">
      <div className="flex h-full flex-col">
        <div className="flex items-center gap-1 p-3"><p className="mr-auto min-w-0 px-2"><span className="font-semibold">{s.caption}</span>{many && <span className="ml-3 text-white/75">{fill(v.of, { a: at + 1, b: shots.length })}</span>}</p>
          <button type="button" aria-label={v.zoomOut} disabled={z <= 1} onClick={() => zoom(z - 0.5)} className="grid size-12 place-items-center rounded-full hover:bg-white/15 disabled:opacity-40"><Icon name="minus" /></button>
          <button type="button" aria-label={v.zoomIn} disabled={z >= 5} onClick={() => zoom(z + 0.5)} className="grid size-12 place-items-center rounded-full hover:bg-white/15 disabled:opacity-40"><Icon name="plus" /></button>
          <button type="button" aria-label={v.close} onClick={() => d.current?.close()} className="grid size-12 place-items-center rounded-full hover:bg-white/15 disabled:opacity-40"><Icon name="close" /></button></div>
        <div className={`relative min-h-0 flex-1 touch-none overflow-hidden ${s.marble ? "marble" : ""} ${z > 1 ? "cursor-grab active:cursor-grabbing" : "cursor-zoom-in"}`} onWheel={(e) => zoom(z - e.deltaY * 0.003)} onDoubleClick={(e) => !(e.target as Element).closest("button") && zoom(z > 1 ? 1 : 2.5)}
          onPointerDown={(e) => { if (z === 1 || (e.target as Element).closest("button")) return; drag.current = { x: e.clientX - p.x, y: e.clientY - p.y }; hold(true); e.currentTarget.setPointerCapture(e.pointerId); }} onPointerMove={(e) => { if (drag.current) { const r = e.currentTarget.getBoundingClientRect(), lx = (r.width * (z - 1)) / 2, ly = (r.height * (z - 1)) / 2; setP({ x: Math.max(-lx, Math.min(lx, e.clientX - drag.current.x)), y: Math.max(-ly, Math.min(ly, e.clientY - drag.current.y)) }); } }} onPointerUp={() => { drag.current = null; hold(false); }} onPointerCancel={() => { drag.current = null; hold(false); }}>
          <img key={s.id} src={s.src} alt={s.alt} draggable={false} className={`viewer-in absolute inset-0 h-full w-full object-contain ${s.marble ? "p-[8%] drop-shadow-[10px_18px_14px_rgba(61,43,23,.35)]" : "p-4"}`} style={{ transform: `translate3d(${p.x}px,${p.y}px,0) scale(${z})`, transition: held ? "none" : "transform .35s cubic-bezier(.2,.7,.2,1)" }} />
          {many && <><button type="button" aria-label={v.prev} onClick={() => show(at - 1)} className="absolute left-3 top-1/2 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-black/55 hover:bg-black/80"><Icon name="left" /></button><button type="button" aria-label={v.next} onClick={() => show(at + 1)} className="absolute right-3 top-1/2 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-black/55 hover:bg-black/80"><Icon name="right" /></button></>}
        </div></div>
    </dialog></div>;
}
