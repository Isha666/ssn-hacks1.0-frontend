import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (
            id.includes("node_modules") &&
            (id.includes("/three/") || id.includes("@react-three"))
          )
            return "spatial-runtime";
          if (id.includes("node_modules") && /react|scheduler/.test(id))
            return "react-runtime";
        },
      },
    },
  },
});
