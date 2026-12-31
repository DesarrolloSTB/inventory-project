import { defineConfig } from "eslint/config";
import nextConfig from "@inventory/eslint-config/next";

const modulePattern = {
  group: ["@/modules/*/*", "!@/modules/*/index", "!@/modules/*/server", "@/modules/*/*/*"],
  message:
    "Import modules only through their public index.ts (@/modules/<name>), or @/modules/<name>/server in Route Handlers.",
};

const labPattern = {
  group: ["@chakra-ui/*", "@mui/*", "@emotion/*", "@/app/lab/*"],
  message: "Chakra UI and Material UI are only for the demos in src/app/lab (ADR-0009).",
};

const eslintConfig = defineConfig([
  ...nextConfig,
  {
    rules: {
      "no-restricted-imports": ["error", { patterns: [modulePattern, labPattern] }],
    },
  },
  {
    files: ["src/app/lab/**", "tests/lab.test.tsx"],
    rules: {
      "no-restricted-imports": ["error", { patterns: [modulePattern] }],
    },
  },
]);

export default eslintConfig;
