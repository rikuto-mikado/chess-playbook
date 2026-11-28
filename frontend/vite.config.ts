/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: "./",
  build: {
    rolldownOptions: {
      output: {
        // Separate long-lived vendor code and the (large, frequently edited) content data
        // so each can be cached independently.
        codeSplitting: {
          groups: [
            { name: "vendor", test: /node_modules/ },
            { name: "content", test: /src[\\/]data[\\/]/ },
          ],
        },
      },
    },
  },
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: ["./src/__tests__/setup.ts"],
  },
});
