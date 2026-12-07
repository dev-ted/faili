# faili

Convert and optimize images, and compress videos, in the browser. Nothing is uploaded: image encoders run as WebAssembly and video uses the browser's WebCodecs, all in Web Workers on the visitor's own machine. Built with TanStack Start, ui-sdk and the Interflect brand.

```bash
npm install
npm run dev              # http://localhost:3000
node src/lib/formats.check.ts   # format rules self-check
node src/lib/stats.check.ts     # dashboard numbers self-check
```

## How it's put together

| Piece                                                                                     | File                                                                                    |
| ----------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Format rules (what converts to what, names, sizes)                                        | `src/lib/formats.ts`                                                                    |
| Encoder worker: decode, resize, encode, thumbnail                                         | `src/workers/encode.worker.ts`                                                          |
| Job store, worker pool, downloads, ZIP                                                    | `src/lib/engine.ts`                                                                     |
| History in IndexedDB (results + thumbnails, local only)                                   | `src/lib/history.ts`                                                                    |
| Overview dashboard: stats + ECharts (tree-shaken, SVG, own chunk)                         | `src/routes/app.overview.tsx`, `src/lib/stats.ts`, `src/components/chart.tsx`           |
| Convert / Optimize workspace                                                              | `src/components/workspace.tsx`                                                          |
| Video: worker (Mediabunny + WebCodecs), queue, page                                       | `src/workers/video.worker.ts`, `src/lib/video.ts`, `src/components/video-workspace.tsx` |
| Offline: service worker, filled with the build's file list by `pwa()` in `vite.config.ts` | `sw.js`                                                                                 |
| Landing page with a live in-browser demo                                                  | `src/routes/index.tsx`, `src/components/scale.tsx`, `src/components/lighter.tsx`        |

Codecs: libavif (`@jsquash/avif`), libwebp, MozJPEG, OxiPNG, SVGO. Decoding uses the browser's own `createImageBitmap`, which also fixes EXIF rotation. Re-encoding drops metadata such as GPS location. Video goes through [Mediabunny](https://mediabunny.dev) on WebCodecs: hardware encoders where the device has them, H.264 for MP4 and VP9 for WebM.

Deploying: serve `/sw.js` with `Cache-Control: no-cache` so updates reach installed copies.

## Features

- [x] **Convert**: JPG, PNG, WebP, AVIF, GIF, BMP, SVG → AVIF, WebP, JPG, PNG, with quality and longest-edge resize
- [x] **Optimize**: same format, smaller file; hands back the original when it can't get smaller
- [x] **Compare**: before/after slider for any result
- [x] **Overview**: saved bytes, files, reduction, per-day, per-format and per-file charts, all from local history
- [x] **History**: kept in the browser's IndexedDB, can be turned off or cleared
- [x] Batch download as ZIP, drop anywhere, paste from clipboard, light/dark theme
- [x] **Compress video**: MP4, MOV, WebM, MKV; keep the format (and codec) or switch to MP4/WebM; aim for a quality level or a file size (picks bitrate and resolution, re-encodes until it fits); resolution cap; sound on/off; one at a time with progress, time left and cancel
- [x] **Installable app (PWA)**: works offline once loaded; floating tab bar on phones; the back button closes open previews and dialogs
- [ ] Video: trim, frame-rate cap, streaming output for multi-GB files
- [ ] Lossy PNG (palette quantization, like TinyPNG), JPEG XL, HEIC input
- [ ] Multithreaded AVIF: serve with COOP/COEP headers
