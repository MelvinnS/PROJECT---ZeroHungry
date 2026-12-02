import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const ADMIN_PRIVILEGED_ENV = ["SUPABASE", "SERVICE", "ROLE", "KEY"].join("_");

const crossAppUserPatterns = [
  {
    group: [
      "@zerohungry/user",
      "@zerohungry/user/*",
      "**/apps/user/**",
      "../user/**",
      "../../user/**",
      "../../../user/**",
      "../../../../user/**",
    ],
    message: "apps/admin dilarang meng-import langsung dari apps/user.",
  },
];

const noServerPatterns = [
  {
    group: [
      "@/server/*",
      "@/server/**",
      "../server/**",
      "../../server/**",
      "../../../server/**",
      "../../../../server/**",
    ],
    message: "Komponen klien, hooks/, dan lib/ dilarang meng-import modul server/.",
  },
];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "public/**",
    "next-env.d.ts",
  ]),
  {
    rules: {
      "no-restricted-imports": ["error", { patterns: crossAppUserPatterns }],
    },
  },
  {
    files: ["components/**/*.{ts,tsx}", "hooks/**/*.{ts,tsx}", "lib/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: [...crossAppUserPatterns, ...noServerPatterns] },
      ],
    },
  },
  {
    files: [
      "app/**/*.{ts,tsx}",
      "components/**/*.{ts,tsx}",
      "hooks/**/*.{ts,tsx}",
      "lib/**/*.{ts,tsx}",
      "proxy.ts",
    ],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: `MemberExpression[property.name='${ADMIN_PRIVILEGED_ENV}']`,
          message:
            "Kunci hak istimewa server hanya boleh dibaca di dalam apps/admin/server/**.",
        },
        {
          selector: `Literal[value='${ADMIN_PRIVILEGED_ENV}']`,
          message:
            "Kunci hak istimewa server hanya boleh direferensikan di dalam apps/admin/server/**.",
        },
      ],
    },
  },
]);

export default eslintConfig;
