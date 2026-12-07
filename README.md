# faili

**Make images and videos lighter, without them leaving your device.**

faili converts and optimizes images and compresses videos entirely in your browser. There is no server and no upload: image encoders run as WebAssembly and video uses the browser's built-in WebCodecs, all inside Web Workers on your own machine.

**Live preview: [faili.frontendted.co.za](https://faili.frontendted.co.za)**

![faili landing page](docs/landing.png)

## Features

| Tool               | What it does                                                                                                                                                                                               |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Convert**        | JPG, PNG, WebP, AVIF, GIF, BMP and SVG into AVIF, WebP, JPG or PNG. Pick a quality, cap the longest edge, compare before and after with a slider, and download one file or the whole batch as a ZIP.       |
| **Optimize**       | Same format, fewer bytes: MozJPEG for JPG, OxiPNG for PNG, SVGO for SVG, plus WebP and AVIF. If a file can't get any smaller, you get the original back.                                                   |
| **Compress video** | MP4, MOV, WebM and MKV. Keep the format (and codec) or switch to MP4 or WebM. Aim for a quality level, or for a file size like 10 MB: faili picks the bitrate and resolution and re-encodes until it fits. |
| **History**        | Every result is kept in the browser's IndexedDB so you can preview and download it again. Select several to download as a ZIP or delete together. Can be switched off.                                     |
| **Overview**       | Bytes saved, files processed and reduction over time, by format and by file, all worked out from local history.                                                                                            |

Also:

- Up to 20 files at a time: drop anywhere on the page, paste from the clipboard, or pick files
- Metadata such as GPS location and camera details is stripped; photos and portrait videos stay upright
- Installable as an app (PWA) that works offline once loaded
- On phones: a floating tab bar, and the back button closes open previews and dialogs
- Light and dark themes

## Privacy

Files never leave the device. Everything happens in the browser tab:

- **Images** are decoded with the browser's `createImageBitmap` (which also applies EXIF rotation) and re-encoded by WebAssembly codecs in a pool of workers.
- **Videos** are decoded and encoded with WebCodecs through [Mediabunny](https://mediabunny.dev), using the device's hardware encoders where it has them.
- **History** lives in IndexedDB in your own browser. Clearing your browser data removes it.

You can check this yourself: open your browser's network panel while a file is processing and you'll see no requests.

## Tech stack

- [TanStack Start](https://tanstack.com/start) and TanStack Router, React 19, TypeScript
- [Tailwind CSS v4](https://tailwindcss.com) and [ui-sdk](https://www.npmjs.com/package/@ui-sdk/react) components
- Image codecs from [jSquash](https://github.com/jamsinclair/jSquash) (libavif, libwebp, MozJPEG, OxiPNG) and [SVGO](https://github.com/svg/svgo)
- [Mediabunny](https://mediabunny.dev) on WebCodecs for video
- [ECharts](https://echarts.apache.org) for the overview charts, [fflate](https://github.com/101arrowz/fflate) for ZIP files
- A small hand-written service worker for offline support

## Getting started

Requires Node.js 22.18 or newer (the self-check scripts run `.ts` files directly).

```bash
npm install
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000).

| Command                         | What it does                                        |
| ------------------------------- | --------------------------------------------------- |
| `npm run dev`                   | Start the dev server on port 3000                   |
| `npm run build`                 | Production build into `.output/`                    |
| `npm run preview`               | Serve the production build locally                  |
| `npm run typecheck`             | Type-check with TypeScript                          |
| `npm run lint`                  | Lint with ESLint                                    |
| `npm run check`                 | Check formatting with Prettier                      |
| `node src/lib/formats.check.ts` | Self-check for format rules and video size planning |
| `node src/lib/stats.check.ts`   | Self-check for the overview numbers                 |

The service worker only registers in production builds, so use `npm run build && npm run preview` to try offline mode.

## Project structure

| Piece                                                                     | Where                                                                                   |
| ------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Landing page with a live in-browser demo                                  | `src/routes/index.tsx`, `src/components/scale.tsx`, `src/components/lighter.tsx`        |
| App shell: header, phone tab bar, service worker registration             | `src/routes/app.tsx`                                                                    |
| Format rules: what converts to what, file names, size plans               | `src/lib/formats.ts`                                                                    |
| Image worker: decode, resize, encode, thumbnail                           | `src/workers/encode.worker.ts`                                                          |
| Image jobs, worker pool, downloads, ZIP                                   | `src/lib/engine.ts`                                                                     |
| Convert and Optimize pages                                                | `src/components/workspace.tsx`, `src/components/compare-dialog.tsx`                     |
| Video worker, queue and page                                              | `src/workers/video.worker.ts`, `src/lib/video.ts`, `src/components/video-workspace.tsx` |
| History storage and page                                                  | `src/lib/history.ts`, `src/routes/app.history.tsx`                                      |
| Overview dashboard                                                        | `src/routes/app.overview.tsx`, `src/lib/stats.ts`, `src/components/chart.tsx`           |
| Back button closes dialogs                                                | `src/lib/use-back-close.ts`                                                             |
| Offline support: service worker template and build plugin                 | `sw.js`, `pwa()` in `vite.config.ts`                                                    |
| SEO: page titles, descriptions, keywords, share cards; sitemap and robots | `src/lib/seo.ts`, `public/sitemap.xml`, `public/robots.txt`                             |
| Theme tokens and animations                                               | `src/styles.css`                                                                        |

## Deploying

The build uses [Nitro](https://nitro.build), which packages the server for whichever host it builds on.

- **Vercel**: import the repo and deploy; no settings needed. Nitro detects Vercel and writes its Build Output format, including the cache headers below.
- **Anywhere else**: `npm run build` produces `.output/`; start it with `node .output/server/index.mjs`. See Nitro's docs for other hosts.

Cache headers (set in `vite.config.ts`):

- `/sw.js` is served with `Cache-Control: no-cache`, so installed copies pick up new versions.
- Files under `/assets/` have content hashes in their names and are cached for a year.

## Browser support

The image tools work in all current browsers. Video compression needs WebCodecs, which current Chrome, Edge, Safari and Firefox have; the page says so when a browser can't encode video. Which videos a browser can read depends on its codecs (HEVC, for example). Tested mainly in Chromium.

## Roadmap

- [ ] Video: trim, frame-rate cap, streaming output for multi-GB files
- [ ] Lossy PNG (palette quantization), JPEG XL, HEIC input
- [ ] Multithreaded AVIF (needs COOP/COEP headers)
