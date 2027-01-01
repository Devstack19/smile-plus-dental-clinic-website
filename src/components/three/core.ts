import {
  ACESFilmicToneMapping, BoxGeometry, BufferAttribute, BufferGeometry, Color, DirectionalLight, Group, HemisphereLight, Mesh, MeshBasicMaterial,
  PCFShadowMap, PerspectiveCamera, PMREMGenerator, Scene, SphereGeometry, BackSide, WebGLRenderer, type Texture,
} from "three";

/** Loads one packed model file made by scripts/models/build.py. */
const cache = new Map<string, Promise<Record<string, BufferGeometry>>>();
export function loadModel(name: string) {
  let p = cache.get(name);
  if (!p) {
    p = read(name); cache.set(name, p);
    p.catch(() => cache.delete(name));
  }
  return p;
}
type Head = Record<string, { lo: number[]; span: number[]; v: number; i: number; at: number }>;
async function read(name: string) {
  const r = await fetch(`/models/${name}.bin`);
  if (!r.ok || !r.body) throw new Error(`model ${name}: ${r.status}`);
  const buf = await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  const n = new DataView(buf).getUint32(0, true), base = 4 + n, pad = (x: number) => (x + 3) & ~3;
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))) as Head, out: Record<string, BufferGeometry> = {};
  for (const [k, h] of Object.entries(head)) {
    const at = base + h.at, q = new Uint16Array(buf, at, h.v * 3), pos = new Float32Array(h.v * 3);
    for (let i = 0; i < q.length; i++) pos[i] = h.lo[i % 3] + (q[i] / 65535) * h.span[i % 3];
    const nAt = at + pad(h.v * 6), g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(pos, 3));
    g.setAttribute("normal", new BufferAttribute(new Int8Array(buf, nAt, h.v * 3), 3, true));
    g.setIndex(new BufferAttribute(new Uint16Array(buf, nAt + pad(h.v * 3), h.i), 1));
    out[k] = g;
  }
  return out;
}

/** A small photographic studio: a dim room with soft boxes. Metal and enamel look real only when they have something to reflect. */
function studio(renderer: WebGLRenderer): Texture {
  const s = new Scene(), box = new BoxGeometry(), used: MeshBasicMaterial[] = [];
  const mat = (c: string, k: number) => { const m = new MeshBasicMaterial({ color: new Color(c).multiplyScalar(k) }); used.push(m); return m; };
  const room = mat("#6b635a", 0.55); room.side = BackSide;
  const ball = new SphereGeometry(12, 24, 16); s.add(new Mesh(ball, room));
  const panel = (c: string, k: number, p: [number, number, number], sz: [number, number, number]) => { const m = new Mesh(box, mat(c, k)); m.position.set(...p); m.scale.set(...sz); m.lookAt(0, 0, 0); s.add(m); };
  panel("#fff4e2", 9, [-5, 6, 5], [5, 3, 0.1]); panel("#ffffff", 5, [6, 3, 4], [1.2, 6, 0.1]); panel("#ffe1b8", 4, [0, -1, 9], [7, 0.5, 0.1]);
  panel("#dfe8e4", 3, [-8, 0, -2], [2, 7, 0.1]); panel("#fff1dc", 6, [3, 9, -3], [6, 2, 0.1]); panel("#1b1a18", 1, [0, -8, 0], [14, 14, 0.1]);
  const gen = new PMREMGenerator(renderer), t = gen.fromScene(s, 0.03).texture;
  gen.dispose(); box.dispose(); ball.dispose(); used.forEach((m) => m.dispose());
  return t;
}

export type Frame = (dt: number, t: number) => boolean;
/** Renderer, lights, resizing and a render loop that sleeps when nothing moves or the canvas is off screen. */
export function createRig(canvas: HTMLCanvasElement, opts: { fov: number; distance: number; exposure?: number; shadows?: boolean }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power", preserveDrawingBuffer: canvas.dataset.capture === "1" });
  renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = opts.exposure ?? 1;
  renderer.shadowMap.enabled = opts.shadows !== false; renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene(), camera = new PerspectiveCamera(opts.fov, 1, 0.1, 50), root = new Group(), env = studio(renderer);
  scene.environment = env; scene.add(root); camera.position.z = opts.distance;
  const key = new DirectionalLight("#fff3df", 2.1); key.position.set(-2.4, 4.2, 4.4); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 5; key.shadow.normalBias = 0.02; key.shadow.bias = -0.0004;
  Object.assign(key.shadow.camera, { left: -2.6, right: 2.6, top: 2.6, bottom: -2.6, near: 1, far: 12 });
  scene.add(key, new HemisphereLight("#fffaf0", "#5a5148", 0.35));
  let w = 0, h = 0, raf = 0, on = true, last = 0, dirty = true, dead = false;
  const frames = new Set<Frame>(), after = new Set<() => void>(), fits = new Set<(aspect: number) => void>();
  const size = () => {
    const r = canvas.parentElement!.getBoundingClientRect(); if (!r.width || !r.height) return;
    w = r.width; h = r.height; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, innerWidth < 768 ? 1.75 : 2)); renderer.setSize(w, h, false);
    camera.aspect = w / h; fits.forEach((f) => f(w / h)); camera.updateProjectionMatrix(); wake();
  };
  const tick = (t: number) => {
    raf = 0; if (dead || !on) return;
    const dt = Math.min(0.05, Math.max(0.001, (t - last) / 1000)); // a frame's own time can be earlier than the clock read that asked for it
     last = t;
    let more = false; for (const f of frames) more = f(dt, t / 1000) || more;
    renderer.render(scene, camera); after.forEach((f) => f());
    dirty = false; if (more || dirty) raf = requestAnimationFrame(tick);
  };
  function wake() { dirty = true; if (!raf && on && !dead) { last = performance.now(); raf = requestAnimationFrame(tick); } }
  const ro = new ResizeObserver(size); ro.observe(canvas.parentElement!);
  const io = new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on) wake(); }, { rootMargin: "80px" }); io.observe(canvas);
  const lost = (e: Event) => { e.preventDefault(); on = false; }, back = () => { on = true; wake(); };
  canvas.addEventListener("webglcontextlost", lost); canvas.addEventListener("webglcontextrestored", back);
  return {
    renderer, scene, camera, root, key, wake, size, width: () => w, height: () => h,
    onFrame: (f: Frame) => { frames.add(f); }, onDrawn: (f: () => void) => { after.add(f); }, onFit: (f: (aspect: number) => void) => { fits.add(f); },
    dispose() {
      dead = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      canvas.removeEventListener("webglcontextlost", lost); canvas.removeEventListener("webglcontextrestored", back);
      env.dispose(); renderer.dispose();
    },
  };
}
export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export const damp = (a: number, b: number, k: number, dt: number) => (k >= 1e3 ? b : a + (b - a) * (1 - Math.exp(-k * dt)));
