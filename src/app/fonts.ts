import localFont from "next/font/local";
// Rasa and Mukta Vaani were drawn for Gujarati and Latin together, so both scripts share one voice.
export const display = localFont({ src: [
  { path: "../../node_modules/@fontsource/rasa/files/rasa-latin-500-normal.woff2", weight: "500" },
  { path: "../../node_modules/@fontsource/rasa/files/rasa-latin-600-normal.woff2", weight: "600" }], variable: "--ff-display", display: "swap", adjustFontFallback: "Times New Roman" });
export const body = localFont({ src: [
  { path: "../../node_modules/@fontsource/mukta-vaani/files/mukta-vaani-latin-400-normal.woff2", weight: "400" },
  { path: "../../node_modules/@fontsource/mukta-vaani/files/mukta-vaani-latin-600-normal.woff2", weight: "600" }], variable: "--ff-body", display: "swap" });
