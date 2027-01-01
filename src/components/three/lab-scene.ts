import { BufferAttribute, BufferGeometry, Group, LatheGeometry, Mesh, MeshPhysicalMaterial, Vector2, Vector3 } from "three";
import { calm, createRig, damp, loadModel } from "./core";

export type SceneId = "anatomy" | "canal" | "crown" | "implant";
export const STEPS: Record<SceneId, number> = { anatomy: 2, canal: 5, crown: 3, implant: 4 };
type Look = { c: string; r: number; coat?: number; metal?: number };
const LOOK = {
  enamel: { c: "#f3ecdb", r: 0.26, coat: 0.55 }, dentine: { c: "#dcbf8a", r: 0.62 }, pulp: { c: "#b23a31", r: 0.42, coat: 0.3 }, bone: { c: "#d9c39a", r: 0.92 }, gum: { c: "#c4736c", r: 0.46, coat: 0.35 },
  sore: { c: "#6e1f26", r: 0.42, coat: 0.3 }, gutta: { c: "#dd7f5d", r: 0.5 }, core: { c: "#cfd8dc", r: 0.45 }, titanium: { c: "#a9abad", r: 0.33, metal: 1 }, collar: { c: "#c9a46c", r: 0.27, metal: 1 }, porcelain: { c: "#fbf7ee", r: 0.16, coat: 0.9 },
} satisfies Record<string, Look>;
/** For each step: how far the part is lifted, or null when it is not in the picture. */
type Part = { file: string; key?: string; look: keyof typeof LOOK; at: (null | number | [number, number, number])[] };
const jaw = (n: number): Part[] => [{ file: "jaw", key: "bone", look: "bone", at: Array(n).fill(0) }, { file: "jaw", key: "gum", look: "gum", at: Array(n).fill(0) }];
const PARTS: Record<SceneId, Part[]> = {
  anatomy: [...jaw(2),
    { file: "anatomy", key: "enamelBack", look: "enamel", at: [0, 0] }, { file: "anatomy", key: "dentineBack", look: "dentine", at: [0, 0] }, { file: "anatomy", key: "pulp", look: "pulp", at: [0, 0] },
    { file: "anatomy", key: "enamelFront", look: "enamel", at: [0, null] }, { file: "anatomy", key: "dentineFront", look: "dentine", at: [0, null] }],
  canal: [...jaw(5),
    { file: "anatomy", key: "enamelBack", look: "enamel", at: [0, null, null, null, null] }, { file: "anatomy", key: "dentineBack", look: "dentine", at: [0, null, null, null, null] }, { file: "anatomy", key: "pulp", look: "sore", at: [0, null, null, null, null] },
    { file: "canal", key: "enamelOpen", look: "enamel", at: [null, 0, 0, 0, null] }, { file: "canal", key: "dentineOpen", look: "dentine", at: [null, 0, 0, 0, null] },
    { file: "canal", key: "gutta", look: "gutta", at: [null, null, 0, 0, 0] }, { file: "canal", key: "core", look: "core", at: [null, null, null, 0, null] },
    { file: "canal", key: "stumpBack", look: "dentine", at: [null, null, null, null, 0] }, { file: "canal", key: "coreCut", look: "core", at: [null, null, null, null, 0] }, { file: "canal", key: "capBack", look: "porcelain", at: [null, null, null, null, 0] }],
  crown: [...jaw(3), { file: "crown", key: "stump", look: "dentine", at: [0, 0, 0] }, { file: "crown", key: "cap", look: "porcelain", at: [null, 1.05, 0.004] }],
  implant: [{ file: "implant", key: "bone", look: "bone", at: [0, 0, 0, 0] }, { file: "implant", key: "gum", look: "gum", at: [0, 0, 0, 0] },
    { file: "screw", look: "titanium", at: [0, 0, 0, 0] }, { file: "implant", key: "abutment", look: "collar", at: [0.62, null, 0, 0] }, { file: "implant", key: "crown", look: "porcelain", at: [1.42, null, null, 0] }],
};
/** Jaw block drops away in the exploded and single-tooth views where it would hide the part. */
export type Spot = { id: string; p: [number, number, number]; steps: number[]; part?: number };
export const SPOTS: Record<SceneId, Spot[]> = {
  anatomy: [
    { id: "enamel", p: [-0.72, 0.62, 0.02], steps: [1] }, { id: "dentine", p: [0.48, 0.42, 0.02], steps: [1] }, { id: "pulp", p: [0, 0.02, 0.32], steps: [1] }, { id: "canal", p: [-0.47, -1.1, 0.08], steps: [1] },
    { id: "gum", p: [1.05, -0.2, 0.02], steps: [0, 1] }, { id: "bone", p: [1.08, -1.4, 0.02], steps: [0, 1] }, { id: "ligament", p: [0.68, -0.98, 0.02], steps: [1] },
    { id: "crown", p: [0.1, 0.62, 0.72], steps: [0] }, { id: "root", p: [-0.45, -1, 0.34], steps: [0] }],
  canal: [
    { id: "sore", p: [0, 0.02, 0.32], steps: [0] }, { id: "opening", p: [0, 0.62, 0.02], steps: [1] }, { id: "cleaned", p: [-0.45, -0.95, 0.02], steps: [1] },
    { id: "gutta", p: [-0.45, -0.95, 0.14], steps: [2, 3, 4] }, { id: "core", p: [0, 0.45, 0.2], steps: [3] }, { id: "cap", p: [-0.55, 0.62, 0.02], steps: [4] }],
  crown: [{ id: "prepared", p: [0.1, 0.45, 0.55], steps: [0, 1] }, { id: "cap", p: [0.1, 0.62, 0.72], steps: [1, 2], part: 3 }, { id: "margin", p: [0.25, 0.06, 0.64], steps: [0, 2] }],
  implant: [{ id: "screw", p: [0, -1, 0.3], steps: [0, 1, 2, 3], part: 2 }, { id: "abutment", p: [0, 0.34, 0.26], steps: [0, 2], part: 3 }, { id: "icrown", p: [0.1, 0.62, 0.72], steps: [0, 3], part: 4 }, { id: "ibone", p: [0.95, -1.3, 0.02], steps: [1, 2, 3] }],
};

/** Gives bone its spongy pores and gum its fine stipple, in the shader, so no texture has to be downloaded. */
function tissue(mat: MeshPhysicalMaterial, depth: number, scale: number) {
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vP;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvP = position;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
varying vec3 vP;
float h3(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
      .replace("#include <color_fragment>", `#include <color_fragment>
float g = n3(vP * ${scale.toFixed(1)}) * .65 + n3(vP * ${(scale * 2.3).toFixed(1)}) * .35;
diffuseColor.rgb *= 1. - ${depth.toFixed(2)} * smoothstep(.5, .68, g) + .05 * (g - .5);`);
  };
  mat.customProgramCacheKey = () => `tissue${depth}`;
}

/** An implant body with a real helical thread, tapering to a rounded tip. */
function screw() {
  const A = 64, L = 250, y0 = -0.2, y1 = -1.86, pos = new Float32Array((A + 1) * (L + 1) * 3), idx: number[] = [];
  const body = (y: number) => { const t = (y - y0) / (y1 - y0); return (t < 0.62 ? 0.255 - 0.02 * t : 0.2426 - (t - 0.62) * 0.26) * (t > 0.93 ? Math.sqrt(Math.max(0, 1 - ((t - 0.93) / 0.07) ** 2)) : 1); };
  for (let j = 0; j <= L; j++) for (let i = 0; i <= A; i++) {
    const t = j / L, y = y0 + (y1 - y0) * t, a = (i / A) * Math.PI * 2, f = (((y / 0.115 - i / A) % 1) + 1) % 1;
    const tooth = Math.max(0, 1 - Math.abs(f - 0.5) * 3.1), fade = Math.min(1, Math.max(0, (t - 0.07) / 0.06)) * Math.min(1, Math.max(0, (0.97 - t) / 0.08));
    const r = body(y) + 0.046 * tooth * fade, k = (j * (A + 1) + i) * 3;
    pos[k] = Math.cos(a) * r; pos[k + 1] = y; pos[k + 2] = Math.sin(a) * r;
    if (j < L && i < A) { const p = j * (A + 1) + i, q = p + A + 1; idx.push(p, p + 1, q, q, p + 1, q + 1); }
  }
  const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
const rim = () => new LatheGeometry([[0.0, -0.2], [0.2, -0.2], [0.245, -0.2], [0.255, -0.21], [0.255, -0.24]].map(([x, y]) => new Vector2(x, y)).reverse(), 64);

export async function mountLab(canvas: HTMLCanvasElement, id: SceneId, opts: { step: number; still?: boolean; place: (id: string, x: number, y: number, on: boolean) => void }) {
  const grain = { bone: [0.2, 19], gum: [0.07, 24] } as Record<string, [number, number]>;
  const files = [...new Set(PARTS[id].map((p) => p.file))].filter((f) => f !== "screw");
  const loaded = Object.fromEntries(await Promise.all(files.map(async (f) => [f, await loadModel(f)] as const)));
  const rig = createRig(canvas, { fov: 30, distance: 8, exposure: 0.98 }), still = opts.still || calm(), own: BufferGeometry[] = [];
  let step = opts.step;
  const inner = new Group(); inner.position.z = 0.4; rig.root.add(inner); // turn about the middle of the block, not its cut face
  const parts = PARTS[id].map((p) => {
    const l: Look = LOOK[p.look], mat = new MeshPhysicalMaterial({ color: l.c, roughness: l.r, metalness: l.metal ?? 0, clearcoat: l.coat ?? 0, clearcoatRoughness: 0.18, envMapIntensity: l.metal ? 1.25 : 0.62 });
    if (grain[p.look]) tissue(mat, ...grain[p.look]);
    let g: BufferGeometry;
    if (p.file === "screw") { g = screw(); own.push(g); } else g = loaded[p.file][p.key!];
    const mesh = new Mesh(g, mat); mesh.castShadow = mesh.receiveShadow = true;
    if (p.file === "screw") { const top = rim(); own.push(top); mesh.add(new Mesh(top, mat)); }
    const v = p.at[step]; mesh.visible = v !== null; mesh.position.y = typeof v === "number" ? v : 0;
    mesh.position.z = 0; inner.add(mesh);
    return { p, mesh, mat, o: v === null ? 0 : 1 };
  });
  // Frame the tallest state, so nothing jumps when the step changes.
  const top = id === "implant" ? 2.55 : id === "crown" ? 2.15 : id === "canal" ? 1.3 : 1.25, bottom = -2.55, half = (top - bottom) / 2 + 0.3, mid = (top + bottom) / 2;
  rig.root.position.y = -mid;
  rig.onFit((a) => { const f = Math.tan((rig.camera.fov * Math.PI) / 360); rig.camera.position.set(0, half * 0.34, Math.max(half / f, 1.75 / f / a)); rig.camera.lookAt(0, 0, 0); });
  let yaw = -0.42, pitch = 0, spin = 0, touched = false, drag: { x: number; y: number } | null = null;
  const rot = rig.root.rotation; rot.y = yaw;
  const down = (e: PointerEvent) => { drag = { x: e.clientX, y: e.clientY }; touched = true; canvas.setPointerCapture(e.pointerId); };
  const move = (e: PointerEvent) => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag = { x: e.clientX, y: e.clientY }; spin = dx * 0.011; yaw += spin; if (e.pointerType === "mouse") pitch = Math.max(-0.5, Math.min(0.75, pitch + dy * 0.007)); rig.wake(); };
  const up = () => { drag = null; rig.wake(); };
  canvas.addEventListener("pointerdown", down); canvas.addEventListener("pointermove", move); canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up);
  rig.onFrame((dt, t) => {
    if (!drag && !still) { yaw += spin; spin *= Math.exp(-4 * dt); } else if (still) spin = 0;
    const sway = touched || still ? 0 : Math.sin(t * 0.5) * 0.16, k = still ? 1e3 : 7;
    rot.y = damp(rot.y, yaw + sway, k, dt); rot.x = damp(rot.x, pitch, k, dt);
    let busy = !(touched || still) || Math.abs(rot.y - yaw) + Math.abs(rot.x - pitch) + Math.abs(spin) > 0.0008;
    for (const q of parts) {
      const v = q.p.at[step], want = v === null ? 0 : 1, y = typeof v === "number" ? v : want ? 0 : q.p.look === "porcelain" || q.p.look === "collar" ? 1.2 : 0, z = !want && /Front/.test(q.p.key ?? "") ? 0.9 : 0;
      q.o = still ? want : damp(q.o, want, want ? 7 : 9, dt); q.mesh.position.y = damp(q.mesh.position.y, y, still ? 1e3 : 4.5, dt); q.mesh.position.z = damp(q.mesh.position.z, z, still ? 1e3 : 4.5, dt);
      if (Math.abs(q.o - want) < 0.01) q.o = want; else busy = true;
      if (q.mesh.visible && Math.abs(q.mesh.position.y - y) + Math.abs(q.mesh.position.z - z) > 0.002) busy = true;
      q.mesh.visible = q.o > 0.01; const see = q.o < 1; if (q.mat.transparent !== see) { q.mat.transparent = see; q.mat.needsUpdate = true; } q.mat.opacity = q.o; q.mesh.castShadow = q.o > 0.6;
    }
    return busy;
  });
  const v = new Vector3(), n = new Vector3();
  rig.onDrawn(() => {
    for (const s of SPOTS[id]) {
      const shown = s.steps.includes(step); v.set(...s.p); if (s.part !== undefined) v.y += parts[s.part].mesh.position.y;
      n.set(0, 0, 1).applyEuler(rot); v.applyMatrix4(inner.matrixWorld).project(rig.camera);
      opts.place(s.id, ((v.x + 1) / 2) * rig.width(), ((1 - v.y) / 2) * rig.height(), shown && n.z > 0.12);
    }
  });
  rig.size();
  return {
    setStep(s: number) { step = s; if (!touched) yaw = -0.42; rig.wake(); },
    turn(by: number) { touched = true; yaw += by; rig.wake(); }, tilt(by: number) { touched = true; pitch = Math.max(-0.5, Math.min(0.75, pitch + by)); rig.wake(); },
    face() { yaw = -0.3; pitch = 0; spin = 0; touched = true; while (rot.y - yaw > Math.PI) rot.y -= 2 * Math.PI; while (yaw - rot.y > Math.PI) rot.y += 2 * Math.PI; rig.wake(); },
    dispose() {
      canvas.removeEventListener("pointerdown", down); canvas.removeEventListener("pointermove", move); canvas.removeEventListener("pointerup", up); canvas.removeEventListener("pointercancel", up);
      parts.forEach((q) => q.mat.dispose()); own.forEach((g) => g.dispose()); rig.dispose(); // model files stay cached for the next visit
    },
  };
}
export type Lab = Awaited<ReturnType<typeof mountLab>>;
