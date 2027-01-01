"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";

/** The clinic's own metal sculpture on a marble wall. The light follows the pointer, as a lamp would across real metal. */
export function Sculpture({ alt, priority, className = "" }: { alt: string; priority?: boolean; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [swept, setSwept] = useState(false);
  useEffect(() => {
    const el = ref.current!;
    if (matchMedia("(prefers-reduced-motion: reduce), (hover: none)").matches) return;
    let frame = 0;
    const move = (e: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        if (r.bottom < 0) return;
        const x = ((e.clientX - r.left) / r.width) * 100, y = ((e.clientY - r.top) / r.height) * 100;
        setSwept(true);
        el.style.setProperty("--lx", `${Math.max(-20, Math.min(120, x))}%`);
        el.style.setProperty("--ly", `${Math.max(-20, Math.min(120, y))}%`);
        el.style.setProperty("--sx", `${(50 - x) * 0.14}px`);
        el.style.setProperty("--sy", `${12 + (50 - y) * 0.08}px`);
      });
    };
    addEventListener("pointermove", move, { passive: true });
    return () => { removeEventListener("pointermove", move); cancelAnimationFrame(frame); };
  }, []);
  return (
    <div ref={ref} className={`relative aspect-[1020/1263] ${swept ? "" : "sweep"} ${className}`}>
      <div aria-hidden className="absolute inset-0 blur-xl" style={{ translate: "var(--sx, 14px) var(--sy, 20px)", background: "#3d2b17", opacity: 0.42, mask: "url(/brand/tooth-mask.webp) center/100% 100%", WebkitMask: "url(/brand/tooth-mask.webp) center/100% 100%" }} />
      <div aria-hidden className="absolute inset-0 blur-[3px]" style={{ translate: "3px 5px", background: "#2c1f11", opacity: 0.5, mask: "url(/brand/tooth-mask.webp) center/100% 100%", WebkitMask: "url(/brand/tooth-mask.webp) center/100% 100%" }} />
      <Image src="/brand/tooth-sculpture.webp" alt={alt} fill sizes="(min-width: 1024px) 38vw, 70vw" priority={priority} className="mount-in" />
      <div aria-hidden className="absolute inset-0 mix-blend-soft-light" style={{ background: "radial-gradient(38% 32% at var(--lx) var(--ly), #fff8e6 0%, #ffe9bf88 45%, transparent 100%)", mask: "url(/brand/tooth-mask.webp) center/100% 100%", WebkitMask: "url(/brand/tooth-mask.webp) center/100% 100%" }} />
    </div>
  );
}
