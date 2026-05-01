import { defineConfig } from "tsup";

export default defineConfig({
  clean: true,
  entry: ["src/server.ts"],
  format: ["esm"],
  noExternal: [/^@pyq\//],
  outDir: "dist",
  platform: "node",
  sourcemap: true,
  target: "node20"
});
