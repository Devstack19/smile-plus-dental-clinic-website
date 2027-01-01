import { CanvasTexture, ExtrudeGeometry, Mesh, MeshPhysicalMaterial, PlaneGeometry, RepeatWrapping, ShadowMaterial, Shape, Vector2 } from "three";
import outline from "./outline.json";
import { calm, createRig, damp } from "./core";

/** Fine horizontal brushing, as on rolled metal sheet. */
function brushed() {
  const c = document.createElement("canvas"); c.width = 512; c.height = 512;
  const x = c.getContext("2d")!; x.fillStyle = "#a0a0a0"; x.fillRect(0, 0, 512, 512);
  let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 5200; i++) { const v = 130 + r() * 70; x.fillStyle = `rgba(${v},${v},${v},${0.04 + r() * 0.07})`; x.fillRect(r() * 512 - 60, r() * 512, 60 + r() * 320, 1); }
  const t = new CanvasTexture(c); t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(0.6, 0.6); t.anisotropy = 4; return t;
}

/** The clinic's wall sculpture as a solid piece of bronze. It leans a little towards the pointer and settles. */
export async function mountSculpture(canvas: HTMLCanvasElement, opts: { still?: boolean } = {}) {
  const rig = createRig(canvas, { fov: 26, distance: 6, exposure: 1.02 });
  const shapes = (outline as [number, number][][]).map((p) => new Shape(p.map(([x, y]) => new Vector2(x, y))));
  const geo = new ExtrudeGeometry(shapes, { depth: 0.07, bevelEnabled: true, bevelSize: 0.016, bevelThickness: 0.02, bevelSegments: 5, bevelOffset: -0.016, curveSegments: 1 });
  // Hammered sheet is never perfectly flat. Bending the face normals slightly lets the light roll across it.
  const pos = geo.attributes.position, nor = geo.attributes.normal;
  for (let i = 0; i < pos.count; i++) if (nor.getZ(i) > 0.9) { const x = pos.getX(i), y = pos.getY(i), a = x * 0.42 + Math.sin(y * 3.1 + x) * 0.07, b = y * 0.3 + Math.sin(x * 3.7) * 0.06, l = Math.hypot(a, b, 1); nor.setXYZ(i, a / l, b / l, 1 / l); }
  const rough = brushed();
  const mat = new MeshPhysicalMaterial({ color: "#c08a58", metalness: 1, roughness: 0.55, roughnessMap: rough, bumpMap: rough, bumpScale: 0.08, anisotropy: 0.35, envMapIntensity: 1.35 });
  const piece = new Mesh(geo, mat); piece.castShadow = true; piece.position.z = 0.06; rig.root.add(piece);
  const wallGeo = new PlaneGeometry(9, 9), wallMat = new ShadowMaterial({ opacity: 0.5 }), wall = new Mesh(wallGeo, wallMat); wall.receiveShadow = true; wall.position.z = -0.1; rig.scene.add(wall);
  rig.key.position.set(-2.2, 3.4, 4.6); rig.key.intensity = 2.6; rig.key.shadow.radius = 9;
  rig.onFit((a) => { rig.camera.position.z = a < 0.86 ? 5.15 * (0.86 / a) : 5.15; });
  const still = opts.still || calm(), rest = { x: 0.03, y: -0.26 }, to = { ...rest };
  rig.root.rotation.set(rest.x, still ? rest.y : -1.15, 0);
  let inside = false;
  const move = (e: PointerEvent) => { inside = true; to.y = rest.y + (e.clientX / innerWidth - 0.5) * 0.75; to.x = rest.x + (e.clientY / innerHeight - 0.5) * 0.28; rig.wake(); };
  if (!still && matchMedia("(hover: hover)").matches) addEventListener("pointermove", move, { passive: true });
  rig.onFrame((dt, t) => {
    if (still) return false;
    const sway = inside ? 0 : Math.sin(t * 0.45) * 0.1, r = rig.root.rotation;
    r.y = damp(r.y, to.y + sway, 2.6, dt); r.x = damp(r.x, to.x, 2.6, dt);
    rig.key.position.x = -2.2 - r.y * 1.6;
    return !inside || Math.abs(r.y - to.y) + Math.abs(r.x - to.x) > 0.0006;
  });
  rig.size();
  return { dispose() { removeEventListener("pointermove", move); geo.dispose(); mat.dispose(); rough.dispose(); wallGeo.dispose(); wallMat.dispose(); rig.dispose(); } };
}
