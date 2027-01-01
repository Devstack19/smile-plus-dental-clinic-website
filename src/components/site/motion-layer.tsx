"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
/**
 * Scroll effects for the public site. Pages mark elements with data-fx and are complete without this file:
 *   words  a heading whose words rise in    mask   a picture uncovered from one edge
 *   drift  slow parallax inside a frame      line   a rule that draws itself      list  children that follow one another
 * Nothing already on screen is hidden first, and nothing runs when the visitor prefers reduced motion.
 */
export function MotionLayer() {
  const path = usePathname();
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let off = () => {}, dead = false;
    const begin = async () => {
      const [{ gsap }, { ScrollTrigger }, { default: Lenis }] = await Promise.all([import("gsap"), import("gsap/ScrollTrigger"), import("lenis")]);
      if (dead) return;
      gsap.registerPlugin(ScrollTrigger); gsap.config({ nullTargetWarn: false });
      const wheel = matchMedia("(hover: hover) and (pointer: fine)").matches, lenis = wheel ? new Lenis({ lerp: 0.13, allowNestedScroll: true, anchors: true, prevent: (n) => !!n.closest("dialog") }) : null;
      const raf = (t: number) => lenis?.raf(t * 1000);
      if (lenis) { lenis.on("scroll", ScrollTrigger.update); gsap.ticker.add(raf); gsap.ticker.lagSmoothing(0); }
      const below = (e: Element) => e.getBoundingClientRect().top > innerHeight * 0.92, all = (k: string) => gsap.utils.toArray<HTMLElement>(`main [data-fx="${k}"]`);
      const ctx = gsap.context(() => {
        const at = (trigger: Element, start = "top 84%") => ({ trigger, start, once: true });
        all("words").filter(below).forEach((e) => gsap.from(e.querySelectorAll(".word > span"), { yPercent: 105, duration: 0.95, ease: "power3.out", stagger: 0.045, clearProps: "transform", scrollTrigger: at(e) }));
        all("mask").filter(below).forEach((e) => gsap.fromTo(e, { clipPath: "inset(0% 0% 100% 0% round 1.5rem)" }, { clipPath: "inset(0% 0% 0% 0% round 1.5rem)", duration: 1.25, ease: "power3.inOut", clearProps: "clipPath", scrollTrigger: at(e, "top 88%") }));
        all("line").filter(below).forEach((e) => gsap.from(e, { scaleX: 0, transformOrigin: "left", duration: 1.3, ease: "power2.inOut", scrollTrigger: at(e) }));
        all("list").filter(below).forEach((e) => gsap.from(e.children, { y: 26, opacity: 0, duration: 0.75, ease: "power2.out", stagger: 0.09, clearProps: "transform,opacity", scrollTrigger: at(e) }));
        all("drift").forEach((e) => gsap.fromTo(e, { yPercent: -5 }, { yPercent: 5, ease: "none", scrollTrigger: { trigger: e.parentElement, start: "top bottom", end: "bottom top", scrub: true } }));
        const stage = document.querySelector(".hero-stage"), piece = document.querySelector(".hero-piece");
        if (stage && piece) gsap.to(piece, { yPercent: 12, ease: "none", scrollTrigger: { trigger: stage, start: "top top", end: "bottom top", scrub: true } });
      });
      // Pictures and late content change the page height, which moves every trigger point.
      let h = document.body.scrollHeight; const ro = new ResizeObserver(() => { const n = document.body.scrollHeight; if (n !== h) { h = n; ScrollTrigger.refresh(); } }); ro.observe(document.body);
      off = () => { ro.disconnect(); ctx.revert(); if (lenis) { gsap.ticker.remove(raf); lenis.destroy(); } };
    };
    const idle = window.requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 200)), id = idle(() => void begin().catch(() => {}));
    return () => { dead = true; (window.cancelIdleCallback ?? clearTimeout)(id as number); off(); };
  }, [path]);
  return null;
}
