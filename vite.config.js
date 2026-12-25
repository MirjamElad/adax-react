import { resolve } from "path";
import { defineConfig } from "vite";

export default defineConfig({
  build: {
    lib: {
      entry: resolve(__dirname, "src/index.tsx"),
      name: "adax-react",
      fileName: "index",
      // cjs is package.json "main"; es is "module"; umd was already published
      formats: ["es", "umd", "cjs"],
    },
    rollupOptions: {
      external: ["react", "adax-core"],
      // Re-exports as plain assignments: Node's ESM loader cannot see the names
      // behind rollup's default getters.
      output: { externalLiveBindings: false },
    },
  },
});
