import { defineConfig } from "eslint/config";
import nextConfig from "@inventory/eslint-config/next";

const eslintConfig = defineConfig([
  ...nextConfig,
  {
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/modules/*/*", "!@/modules/*/index"],
              message:
                "Import modules only through their public index.ts (@/modules/<name>).",
            },
          ],
        },
      ],
    },
  },
]);

export default eslintConfig;
