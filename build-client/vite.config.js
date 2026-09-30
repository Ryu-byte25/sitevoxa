import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    target: "es2020",
    cssCodeSplit: true,
    sourcemap: false,
    rolldownOptions: {
      output: {
        codeSplitting: true,
        advancedChunks: {
          groups: [
            {
              name: "react-vendor",
              test: /node_modules\/(react|react-dom|react-router|react-router-dom)\//,
              priority: 30,
            },
            {
              name: "charts-vendor",
              test: /node_modules\/(recharts|d3-|victory|chart\.js)\//,
              priority: 20,
            },
            {
              name: "ui-vendor",
              test: /node_modules\/(lucide-react|framer-motion|sonner)\//,
              priority: 10,
            },
          ],
        },
      },
    },
  },
});