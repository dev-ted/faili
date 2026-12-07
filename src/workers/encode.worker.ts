/// <reference lib="webworker" />
import { FORMATS, fitWithin, type Format } from "@/lib/formats"

export interface EncodeRequest {
  id: string
  file: File
  format: Format
  quality: number
  maxEdge: number | null
  /** SVGs rasterized on the main thread: workers can't decode SVG. */
  pixels?: ImageData
}

export type EncodeResult =
  | {
      id: string
      ok: true
      blob: Blob
      thumb: Blob
      width: number
      height: number
    }
  | { id: string; ok: false; error: string }

const encoders: Record<
  Exclude<Format, "svg">,
  (image: ImageData, quality: number) => Promise<ArrayBuffer>
> = {
  avif: async (image, quality) =>
    (await import("@jsquash/avif/encode")).default(image, {
      quality,
      speed: 6,
    }),
  webp: async (image, quality) =>
    (await import("@jsquash/webp/encode")).default(image, { quality }),
  jpeg: async (image, quality) =>
    (await import("@jsquash/jpeg/encode")).default(image, { quality }),
  png: async (image) =>
    (await import("@jsquash/oxipng/optimise")).default(image, { level: 2 }),
}

async function decode(file: File, maxEdge: number | null): Promise<ImageData> {
  // createImageBitmap applies EXIF orientation, so rotated phone photos come out upright.
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error(
      "This file couldn't be read. It may be damaged or not really an image."
    )
  })
  const { width, height } = fitWithin(bitmap.width, bitmap.height, maxEdge)
  const canvas = new OffscreenCanvas(width, height)
  const ctx = canvas.getContext("2d")!
  ctx.imageSmoothingQuality = "high"
  ctx.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()
  return ctx.getImageData(0, 0, width, height)
}

async function thumbnail(image: ImageData): Promise<Blob> {
  const { width, height } = fitWithin(image.width, image.height, 160)
  const source = new OffscreenCanvas(image.width, image.height)
  source.getContext("2d")!.putImageData(image, 0, 0)
  const canvas = new OffscreenCanvas(width, height)
  const ctx = canvas.getContext("2d")!
  ctx.imageSmoothingQuality = "high"
  ctx.drawImage(source, 0, 0, width, height)
  return canvas.convertToBlob({ type: "image/webp", quality: 0.8 })
}

async function optimizeSvg(file: File) {
  const { optimize } = await import("svgo/browser")
  const { data } = optimize(await file.text(), { multipass: true })
  const blob = new Blob([data], { type: FORMATS.svg.mime })
  const size = data.match(/viewBox="[\d.\s-]+\s([\d.]+)\s([\d.]+)"/)
  return {
    blob,
    thumb: blob,
    width: Number(size?.[1] ?? 0),
    height: Number(size?.[2] ?? 0),
  }
}

async function run(req: EncodeRequest) {
  if (req.format === "svg") return optimizeSvg(req.file)
  const image = req.pixels ?? (await decode(req.file, req.maxEdge))
  const [buffer, thumb] = await Promise.all([
    encoders[req.format](image, req.quality),
    thumbnail(image),
  ])
  return {
    blob: new Blob([buffer], { type: FORMATS[req.format].mime }),
    thumb,
    width: image.width,
    height: image.height,
  }
}

self.onmessage = async ({ data: req }: MessageEvent<EncodeRequest>) => {
  try {
    self.postMessage({
      id: req.id,
      ok: true,
      ...(await run(req)),
    } satisfies EncodeResult)
  } catch (error) {
    const message =
      error instanceof Error && error.message
        ? error.message
        : "Encoding failed."
    self.postMessage({
      id: req.id,
      ok: false,
      error: message,
    } satisfies EncodeResult)
  }
}
