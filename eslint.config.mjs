import next from "eslint-config-next/core-web-vitals";
import ts from "eslint-config-next/typescript";
export default [...next, ...ts, { ignores: [".next/**", "next-env.d.ts"] }, { rules: {
  "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
  "@next/next/no-img-element": "off", // plain images are used only for signed private files, staff uploads and data URLs, which the optimiser must not cache
  "@next/next/no-html-link-for-pages": "off", // links between the public site and the staff area cross root layouts and need a full load
} }];
