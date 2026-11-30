import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// The project folder (where this file is)
const root = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      // "@/lib/format" means <project>/lib/format, the same as in tsconfig.json
      "@": root,
      // "server-only" comes with Next.js; in tests we load an empty file instead
      "server-only": path.join(root, "tests/server-only.ts"),
    },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
  },
});
