import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import { playwright } from "@vitest/browser-playwright";
export default defineConfig({
  resolve: {
    alias: {
      "next/link": fileURLToPath(new URL("./tests/link.ts", import.meta.url)),
    },
  },
  test: {
    include: ["tests/*.visual.tsx"],
    browser: {
      enabled: true,
      provider: playwright({ launchOptions: { channel: "chrome" } }),
      instances: [{ browser: "chromium" }],
      headless: true,
    },
  },
});
