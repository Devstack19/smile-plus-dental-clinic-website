import type { SceneId } from "@/components/three/lab-scene";
/** Which 3D model explains a treatment, and the picture that stands for it in lists. Treatments without a fitting model show the whole tooth. */
const MAP: Record<string, { scene: SceneId; step: number }> = {
  "root-canal-treatment": { scene: "canal", step: 2 }, "dental-implants": { scene: "implant", step: 3 }, "crowns-and-bridges": { scene: "crown", step: 1 }, "gum-treatment": { scene: "anatomy", step: 1 }, "dental-fillings": { scene: "anatomy", step: 1 },
};
export const sceneFor = (slug: string) => MAP[slug] ?? { scene: "anatomy" as SceneId, step: 0 };
export const hasModel = (slug: string) => slug in MAP;
