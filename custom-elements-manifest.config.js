import cally from "./cem-plugin.js";

const { plugin, overrideModuleCreation } = cally();

export default {
  globs: ["src/**/*.{ts,tsx}"],
  exclude: [
    "src/**/*.test.*",
    "src/utils/test.ts",
    "src/utils/test-jsx/**",
    "src/utils/jsx-static/**",
  ],
  outdir: "dist",
  // the path to the manifest is already in package.json
  packagejson: false,
  overrideModuleCreation,
  plugins: [plugin],
};
