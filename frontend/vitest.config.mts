import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    // Same alias as tsconfig.json ("@/*" -> "./src/*"), so tests can import like the app does.
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    // Pure-function tests only: no DOM needed.
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
});
