import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import { katalogPlugin } from "./src/katalog/vite-plugin.ts";

export default defineConfig({
  plugins: [react(), katalogPlugin()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.test.{ts,tsx}", "scripts/**/*.test.ts"],
  },
});
