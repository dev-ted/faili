export type Format = "avif" | "webp" | "jpeg" | "png" | "svg"
export type OutputFormat = Exclude<Format, "svg">
export type Mode = "convert" | "optimize"
export type VideoFormat = "mp4" | "webm" | "mov" | "mkv"

export interface Settings {
  /** "original" keeps the source format: that's what Optimize does. */
  format: OutputFormat | "original"
  quality: number
  maxEdge: number | null
}

/** Most files taken from one drop, paste or pick. Keeps memory and the worker queue sane. */
export const MAX_FILES = 20

export const FORMATS: Record<
  Format,
  { label: string; ext: string; mime: string; lossy: boolean }
> = {
  avif: { label: "AVIF", ext: "avif", mime: "image/avif", lossy: true },
  webp: { label: "WebP", ext: "webp", mime: "image/webp", lossy: true },
  jpeg: { label: "JPG", ext: "jpg", mime: "image/jpeg", lossy: true },
  png: { label: "PNG", ext: "png", mime: "image/png", lossy: false },
  svg: { label: "SVG", ext: "svg", mime: "image/svg+xml", lossy: false },
}

export const VIDEO_FORMATS: Record<
  VideoFormat,
  { label: string; ext: string; mime: string }
> = {
  mp4: { label: "MP4", ext: "mp4", mime: "video/mp4" },
  webm: { label: "WebM", ext: "webm", mime: "video/webm" },
  mov: { label: "MOV", ext: "mov", mime: "video/quicktime" },
  mkv: { label: "MKV", ext: "mkv", mime: "video/x-matroska" },
}

/** "Keep format": the container a video already uses. */
export function videoFormatOf(mime: string): VideoFormat {
  return (
    (Object.keys(VIDEO_FORMATS) as VideoFormat[]).find(
      (f) => VIDEO_FORMATS[f].mime === mime
    ) ?? "mp4"
  )
}

const ALL_FORMATS = { ...FORMATS, ...VIDEO_FORMATS }

export function formatLabel(format: Format | VideoFormat): string {
  return ALL_FORMATS[format].label
}

const VIDEO_SOURCES: Partial<Record<string, string>> = {
  "video/mp4": "MP4",
  "video/quicktime": "MOV",
  "video/webm": "WebM",
  "video/x-matroska": "MKV",
}

/** What the Video page takes. The browser still has to be able to decode what's inside. */
export const VIDEO_ACCEPT = [
  ...Object.keys(VIDEO_SOURCES),
  ".mp4",
  ".m4v",
  ".mov",
  ".webm",
  ".mkv",
]

const SOURCES: Partial<
  Record<string, { label: string; optimizeAs: Format | null }>
> = {
  "image/jpeg": { label: "JPG", optimizeAs: "jpeg" },
  "image/png": { label: "PNG", optimizeAs: "png" },
  "image/webp": { label: "WebP", optimizeAs: "webp" },
  "image/avif": { label: "AVIF", optimizeAs: "avif" },
  "image/svg+xml": { label: "SVG", optimizeAs: "svg" },
  // Re-encoding these in place would drop animation or gain nothing; convert them instead.
  "image/gif": { label: "GIF", optimizeAs: null },
  "image/bmp": { label: "BMP", optimizeAs: null },
}

const EXT_MIME: Partial<Record<string, string>> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  avif: "image/avif",
  svg: "image/svg+xml",
  gif: "image/gif",
  bmp: "image/bmp",
  mp4: "video/mp4",
  m4v: "video/mp4",
  mov: "video/quicktime",
  webm: "video/webm",
  mkv: "video/x-matroska",
}

/** Browsers sometimes report an empty type (drag from some apps); fall back to the extension. */
export function mimeOf(file: { name: string; type: string }): string {
  if (SOURCES[file.type] || VIDEO_SOURCES[file.type]) return file.type
  return EXT_MIME[file.name.split(".").pop()?.toLowerCase() ?? ""] ?? file.type
}

export function sourceLabel(mime: string): string {
  return SOURCES[mime]?.label ?? VIDEO_SOURCES[mime] ?? "File"
}

export function acceptFor(mode: Mode): string[] {
  const mimes = Object.keys(SOURCES).filter(
    (m) => mode === "convert" || SOURCES[m]?.optimizeAs
  )
  return [
    ...mimes,
    ...Object.keys(EXT_MIME)
      .filter((e) => mimes.includes(EXT_MIME[e] ?? ""))
      .map((e) => `.${e}`),
  ]
}

/** The format a file ends up in, or null when this mode can't handle it. */
export function targetFormat(mime: string, settings: Settings): Format | null {
  const source = SOURCES[mime]
  if (!source) return null
  if (settings.format === "original") return source.optimizeAs
  return settings.format
}

export function outputName(name: string, format: Format | VideoFormat): string {
  const stem = name.replace(/\.[^.]+$/, "") || "file"
  return `${stem}.${ALL_FORMATS[format].ext}`
}

/** photo.avif, photo (2).avif, photo (3).avif … */
export function dedupeNames(names: string[]): string[] {
  const seen = new Map<string, number>()
  return names.map((name) => {
    const count = (seen.get(name) ?? 0) + 1
    seen.set(name, count)
    return count === 1 ? name : name.replace(/(\.[^.]+)?$/, ` (${count})$1`)
  })
}

export function formatBytes(bytes: number): string {
  if (bytes < 1000) return `${bytes} B`
  const units = ["KB", "MB", "GB"]
  let value = bytes / 1000
  let unit = 0
  while (value >= 1000 && unit < units.length - 1) {
    value /= 1000
    unit++
  }
  return `${value.toFixed(value < 10 ? 1 : 0)} ${units[unit]}`
}

/** Positive = smaller than before. */
export function savedPercent(before: number, after: number): number {
  if (before === 0) return 0
  // Never claim 100%: there's always a file left.
  return Math.min(99, Math.round((1 - after / before) * 100))
}

export function fitWithin(
  width: number,
  height: number,
  maxEdge: number | null
) {
  const scale = maxEdge ? Math.min(1, maxEdge / Math.max(width, height)) : 1
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  }
}

/**
 * Scales a video so its short side is at most `shortSide` (720 → "720p", portrait or landscape).
 * Encoders want even dimensions.
 */
export function fitShortSide(
  width: number,
  height: number,
  shortSide: number | null
) {
  const scale = shortSide ? Math.min(1, shortSide / Math.min(width, height)) : 1
  const even = (n: number) => Math.max(2, Math.round((n * scale) / 2) * 2)
  return { width: even(width), height: even(height) }
}

const AUDIO_BPS = 96_000
// Bits per pixel per frame (at 30 fps) below which a resolution turns to mush.
const MIN_BPP = 0.04
const STEPS = [2160, 1440, 1080, 720, 480, 360, 240]

/** The next standard resolution below this short side, or null at the bottom. */
export function stepDown(shortSide: number): number | null {
  return STEPS.find((s) => s < shortSide) ?? null
}

/**
 * How to make a video land under `targetBytes`: the video bitrate to ask for, and the
 * largest resolution that bitrate can still carry. null when even 240p can't fit.
 */
export function sizePlan(
  targetBytes: number,
  seconds: number,
  {
    width,
    height,
    shortSide,
    audio,
  }: { width: number; height: number; shortSide: number | null; audio: boolean }
): { bitrate: number; shortSide: number; audioBitrate: number } | null {
  // 4% for container overhead and encoder wobble.
  const total = (targetBytes * 8 * 0.96) / Math.max(seconds, 0.1)
  const bitrate = Math.floor(total - (audio ? AUDIO_BPS : 0))
  if (bitrate < 50_000) return null

  const source = Math.min(width, height)
  const cap = Math.min(shortSide ?? source, source)
  const sides = [cap, ...STEPS.filter((s) => s < cap)]
  const needs = (side: number) => {
    const { width: w, height: h } = fitShortSide(width, height, side)
    return w * h * 30 * MIN_BPP
  }
  return {
    bitrate,
    shortSide: sides.find((side) => bitrate >= needs(side)) ?? sides.at(-1)!,
    audioBitrate: AUDIO_BPS,
  }
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const pad = (n: number) => String(n).padStart(2, "0")
  return h ? `${h}:${pad(m)}:${pad(s % 60)}` : `${m}:${pad(s % 60)}`
}
