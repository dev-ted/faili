import { readFileSync } from "node:fs"
import { defineConfig, type Plugin } from "vite"
import { tanstackStart } from "@tanstack/react-start/plugin/vite"
import viteReact from "@vitejs/plugin-react"
import { nitro } from "nitro/vite"
import tailwindcss from "@tailwindcss/vite"

export default defineConfig({
  resolve: { tsconfigPaths: true },
  // nitro() packages the server for the host it builds on (Vercel's format on Vercel).
  plugins: [
    tailwindcss(),
    tanstackStart(),
    nitro({
      // Installed copies must always ask for a new service worker, or updates never land.
      routeRules: { "/sw.js": { headers: { "cache-control": "no-cache" } } },
    }),
    viteReact(),
    pwa(),
  ],
  // The codecs load their .wasm relative to themselves; pre-bundling breaks that.
  optimizeDeps: {
    exclude: [
      "@jsquash/avif",
      "@jsquash/webp",
      "@jsquash/jpeg",
      "@jsquash/oxipng",
    ],
  },
  worker: { format: "es" },
})

const PAGES = [
  "/",
  "/app",
  "/app/overview",
  "/app/optimize",
  "/app/video",
  "/app/history",
]
const PUBLIC = [
  "/manifest.json",
  "/favicon.svg",
  "/icon-192.png",
  "/icon-512.png",
  "/apple-touch-icon.png",
]

/** Emits sw.js with the list of every file this build made, so all of it works offline. */
function pwa(): Plugin {
  return {
    name: "faili-pwa",
    apply: "build",
    applyToEnvironment: (env) => env.name === "client",
    generateBundle(_, bundle) {
      const files = [
        ...PUBLIC,
        ...Object.keys(bundle)
          .filter((f) => !f.endsWith(".map"))
          .map((f) => `/${f}`),
      ]
      const source = readFileSync("sw.js", "utf8")
        .replace("self.__FILES__", JSON.stringify(files))
        .replace("self.__PAGES__", JSON.stringify(PAGES))
      this.emitFile({ type: "asset", fileName: "sw.js", source })
    },
  }
}
