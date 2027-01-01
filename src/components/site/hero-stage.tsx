"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
/** The clinic's sculpture, lit on a dark stone wall. A picture shows at once. On larger screens the 3D piece takes over when the browser is idle. */
export function HeroStage({ alt }: { alt: string }) {
  const canvas = useRef<HTMLCanvasElement>(null), [on, set] = useState(false);
  useEffect(() => {
    const c = navigator as { connection?: { saveData?: boolean } };
    if (!matchMedia("(min-width: 768px) and (prefers-reduced-motion: no-preference)").matches || c.connection?.saveData) return;
    let dead = false, stop = () => {};
    const start = () => import("@/components/three/sculpture-scene").then((m) => (dead ? null : m.mountSculpture(canvas.current!))).then((s) => { if (!s) return; if (dead) return s.dispose(); stop = s.dispose; set(true); }).catch(() => {});
    const t = setTimeout(() => ("requestIdleCallback" in window ? requestIdleCallback(start, { timeout: 2000 }) : start()), 1300);
    return () => { dead = true; clearTimeout(t); stop(); };
  }, []);
  return <div className="hero-piece relative aspect-[900/1060]">
    <Image src="/models/sculpture-0.webp" alt={alt} fill preload sizes="(min-width:1024px) 34vw, 60vw" className={`object-contain transition-opacity duration-1000 ${on ? "opacity-0" : "opacity-100"}`} />
    <canvas ref={canvas} aria-hidden className={`absolute inset-0 h-full w-full transition-opacity duration-1000 ${on ? "opacity-100" : "opacity-0"}`} />
  </div>;
}
