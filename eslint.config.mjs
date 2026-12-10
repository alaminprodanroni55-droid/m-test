// eslint.config.mjs
// Flat config for ESLint 9. Next.js core-web-vitals rules are loaded through
// FlatCompat because eslint-config-next still ships as a legacy config.
import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const eslintConfig = [
  { ignores: ["node_modules/**", ".next/**", "out/**", "coverage/**", "playwright-report/**"] },
  ...compat.extends("next/core-web-vitals", "prettier"),
  {
    rules: {
      // Remote, user-uploaded media intentionally use plain <img> tags where
      // next/image optimization is not applicable.
      "@next/next/no-img-element": "off",
    },
  },
];

export default eslintConfig;
