import next from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const config = [
  ...next,
  ...nextTs,
  // A leading underscore marks a value taken out on purpose, as when removing a field before hashing.
  { rules: { "@typescript-eslint/no-unused-vars": ["warn", { varsIgnorePattern: "^_", ignoreRestSiblings: true }] } },
  { ignores: [".next/**", "node_modules/**", "warg-dashboard-references/**", "docs/**", "next-env.d.ts"] },
];

export default config;
