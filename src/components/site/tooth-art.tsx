/** Anatomical illustrations. `focus` lights one part and quiets the rest. Simplified for teaching, not to scale. */
export type Focus = "pulp" | "gap" | "surface" | "unsure" | "canal" | "implant" | "cosmetic" | "none";
const ENAMEL = "M100 200C95 140 125 115 155 128c17 8 27 18 35 18s18-10 35-18c30-13 60 12 55 72-2 35-10 55-18 72H118c-8-17-16-37-18-72Z";
const DENTINE = "M120 205c-2-40 18-57 38-47 14 8 24 14 32 14s18-6 32-14c20-10 40 7 38 47-1 30 2 57 2 80 0 75-12 145-30 185-6 12-16 10-18-4-6-46-8-96-24-126-16 30-18 80-24 126-2 14-12 16-18 4-18-40-30-110-30-185 0-23 3-50 2-80Z";
const PULP = "M160 215c-2-15 6-19 14-11 8 8 24 8 32 0 8-8 16-4 14 11-1 30 10 85 16 145 2 40-4 80-12 98-2-18-6-68-16-118-6-30-12-50-18-54-6 4-12 24-18 54-10 50-14 100-16 118-8-18-14-58-12-98 6-60 17-115 16-145Z";

export function ToothArt({ focus = "none", className, title }: { focus?: Focus; className?: string; title?: string }) {
  const f = { canal: "pulp", implant: "gap", cosmetic: "surface" }[focus as string] ?? focus;
  const dim = (part: string) => ({ opacity: f === "none" || f === "unsure" || f === part ? 1 : 0.34, transition: "opacity .45s" });
  const pulpHot = f === "pulp", implanted = f === "gap";
  return (
    <svg viewBox="0 0 560 540" className={className} role={title ? "img" : undefined} aria-hidden={title ? undefined : true}>
      {title && <title>{title}</title>}
      <defs>
        <linearGradient id="ta-bone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e9dfcb" /><stop offset="1" stopColor="#dccfb5" /></linearGradient>
        <linearGradient id="ta-gum" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d9a79a" /><stop offset="1" stopColor="#c88f82" /></linearGradient>
        <linearGradient id="ta-enamel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" /><stop offset=".55" stopColor="#f6f3ea" /><stop offset="1" stopColor="#dcd7c8" /></linearGradient>
        <linearGradient id="ta-metal" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#6b4d2b" /><stop offset=".4" stopColor="#c9a878" /><stop offset=".55" stopColor="#a5835a" /><stop offset="1" stopColor="#64472a" /></linearGradient>
        <pattern id="ta-pores" width="34" height="28" patternUnits="userSpaceOnUse"><path d="M6 8q3-3 6 0t-3 4q-4 0-3-4ZM22 20q3-2 5 0t-3 3q-3 0-2-3Z" fill="#c9b894" opacity=".55" /></pattern>
        <clipPath id="ta-frame"><rect width="560" height="540" rx="28" /></clipPath>
      </defs>
      <g clipPath="url(#ta-frame)">
        <rect width="560" height="540" fill="#f1eee7" />
        <path d="M0 318c50-14 92-10 118-6h144c28-6 60-4 92 2 44 6 78 6 130 0 30-3 50-2 76 4v222H0Z" fill="url(#ta-bone)" />
        <path d="M0 318c50-14 92-10 118-6h144c28-6 60-4 92 2 44 6 78 6 130 0 30-3 50-2 76 4v222H0Z" fill="url(#ta-pores)" />
        <path d="M0 276c44 0 84-16 110-22 8 8 12 14 12 22h136c0-8 4-14 12-22 26 8 52 22 84 26 44 8 86 8 130 0 32-5 52-4 76-2v42c-26-6-46-7-76-4-52 6-86 6-130 0-32-6-64-8-92-2H118c-26-4-68-8-118 6Z" fill="url(#ta-gum)" />
        <g style={dim("surface")}><path d={ENAMEL} fill="url(#ta-enamel)" stroke="#cfc8b6" strokeWidth="1.5" /></g>
        <g style={{ opacity: f === "surface" || implanted ? 0.5 : 1, transition: "opacity .45s" }}><path d={DENTINE} fill="#f0e2bf" stroke="#dcc99b" strokeWidth="1.2" /></g>
        <g style={dim("pulp")}>
          <path d={PULP} fill={pulpHot ? "#b9543f" : "#d08d7c"} style={{ transition: "fill .45s" }} />
          <path d="M182 232c-6 50-20 120-28 190M198 232c6 50 20 120 28 190" stroke="#fff" strokeOpacity=".45" strokeWidth="2" fill="none" strokeLinecap="round" />
        </g>
        {f === "surface" && <g fill="none" stroke="#8c7052" strokeWidth="2.5" strokeLinecap="round"><path d="M240 124l12 16 14-2" stroke="#6b5238" /><path d="M124 226c-6-20-8-46 2-66" stroke="#fff" strokeWidth="7" opacity=".9" /></g>}
        <g style={dim("gap")}>
          <path d="M352 246c-6-52 6-98 30-98 16 0 24 12 37 12s21-12 37-12c24 0 36 46 30 98-3 16-8 24-14 30H366c-6-6-11-14-14-30Z" fill={implanted ? "url(#ta-enamel)" : "none"} stroke="#8c7052" strokeWidth="2" strokeDasharray={implanted ? "0" : "6 7"} style={{ transition: "fill .45s" }} />
          <g style={{ opacity: implanted ? 1 : 0, translate: implanted ? "0 0" : "0 -24px", transition: "opacity .45s, translate .6s cubic-bezier(.2,.7,.2,1)" }}>
            <path d="M405 268h28l4 32h-36Z" fill="url(#ta-metal)" />
            <path d="M396 300h46l-6 120c-1 14-8 24-17 24s-16-10-17-24Z" fill="url(#ta-metal)" />
            <path d="M392 320l54-8M393 340l52-8M394 360l50-8M396 380l46-7M398 400l42-7M401 419l35-6" stroke="#4f3820" strokeWidth="3.500" strokeLinecap="round" />
          </g>
        </g>
      </g>
    </svg>
  );
}
const FOCUS: Record<string, Focus> = { "root-canal-treatment": "canal", "dental-implants": "implant", "cosmetic-dentistry": "cosmetic", "teeth-whitening": "cosmetic", "dental-fillings": "surface", "crowns-and-bridges": "gap" };
export const artFor = (slug: string): Focus => FOCUS[slug] ?? "none";
