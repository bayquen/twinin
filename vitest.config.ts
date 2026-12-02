import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
    resolve: {
        // Mirrors tsconfig "paths": "@/lib/x" -> "src/lib/x". Vitest doesn't read tsconfig paths on its own.
        alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
    },
    test: { environment: "node" },
});