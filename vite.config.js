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
    },
  },
});
