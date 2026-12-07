import { useSyncExternalStore } from "react"
import { zip, type AsyncZippable } from "fflate"
import type { EncodeRequest, EncodeResult } from "@/workers/encode.worker"
import {
  dedupeNames,
  fitWithin,
  mimeOf,
  outputName,
  targetFormat,
  type Format,
  type Mode,
  type Settings,
} from "./formats"
import { history } from "./history"

export interface Job {
  id: string
  mode: Mode
  file: File
  from: string
  to: Format
  outName: string
  status: "queued" | "working" | "done" | "error"
  previewUrl: string
  out?: Blob
  outUrl?: string
  width?: number
  height?: number
  /** Optimizing made it bigger, so the original is handed back untouched. */
  keptOriginal?: boolean
  error?: string
}

let jobs: Job[] = []
const listeners = new Set<() => void>()

function update(id: string, patch: Partial<Job>) {
  jobs = jobs.map((job) => (job.id === id ? { ...job, ...patch } : job))
  listeners.forEach((fn) => fn())
}

function setJobs(next: Job[]) {
  jobs = next
  listeners.forEach((fn) => fn())
}

const subscribe = (fn: () => void) => {
  listeners.add(fn)
  return () => void listeners.delete(fn)
}

export function useJobs(mode: Mode): Job[] {
  const all = useSyncExternalStore(
    subscribe,
    () => jobs,
    () => jobs
  )
  return all.filter((job) => job.mode === mode)
}

// ── Worker pool ────────────────────────────────────────────────────────
// ponytail: single-threaded codecs, one per worker. Multithreaded AVIF needs COOP/COEP headers.
const queue: { req: EncodeRequest; done: (r: EncodeResult) => void }[] = []
const idle: Worker[] = []
let spawned = 0
const poolSize = () =>
  Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 4) - 1))

function pump() {
  while (queue.length) {
    let worker = idle.pop()
    if (!worker && spawned < poolSize()) {
      worker = new Worker(
        new URL("../workers/encode.worker.ts", import.meta.url),
        { type: "module" }
      )
      spawned++
    }
    if (!worker) return
    const { req, done } = queue.shift()!
    const w = worker
    w.onmessage = ({ data }: MessageEvent<EncodeResult>) => {
      idle.push(w)
      done(data)
      pump()
    }
    w.postMessage(req)
  }
}

function encode(req: EncodeRequest): Promise<EncodeResult> {
  return new Promise((done) => {
    queue.push({ req, done })
    pump()
  })
}

async function rasterizeSvg(
  file: File,
  maxEdge: number | null
): Promise<ImageData> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode().catch(() => {
      throw new Error("This SVG couldn't be read. It may be malformed.")
    })
    // SVGs without width/height report 0×0 in some browsers.
    const { width, height } = fitWithin(
      img.naturalWidth || 1024,
      img.naturalHeight || 1024,
      maxEdge ?? 4096
    )
    const canvas = new OffscreenCanvas(width, height)
    const ctx = canvas.getContext("2d")!
    ctx.drawImage(img, 0, 0, width, height)
    return ctx.getImageData(0, 0, width, height)
  } finally {
    URL.revokeObjectURL(url)
  }
}

// ── Public API ─────────────────────────────────────────────────────────
export interface ProcessOptions {
  /** The landing page demo shouldn't land in someone's history. */
  record?: boolean
}

export async function process(
  file: File,
  mode: Mode,
  settings: Settings,
  { record = true }: ProcessOptions = {}
) {
  const from = mimeOf(file)
  const to = targetFormat(from, settings)
  if (!to) return null

  const job: Job = {
    id: crypto.randomUUID(),
    mode,
    file,
    from,
    to,
    outName: outputName(file.name, to),
    status: "queued",
    previewUrl: URL.createObjectURL(file),
  }
  if (record) setJobs([job, ...jobs])

  const run = async (): Promise<Job> => {
    if (record) update(job.id, { status: "working" })
    const pixels =
      from === "image/svg+xml" && to !== "svg"
        ? await rasterizeSvg(file, settings.maxEdge)
        : undefined
    const result = await encode({
      id: job.id,
      file,
      format: to,
      quality: settings.quality,
      maxEdge: settings.maxEdge,
      pixels,
    })
    if (!result.ok) throw new Error(result.error)

    const keptOriginal = mode === "optimize" && result.blob.size >= file.size
    const out = keptOriginal ? file : result.blob
    const finished: Job = {
      ...job,
      status: "done",
      out,
      outUrl: URL.createObjectURL(out),
      width: result.width,
      height: result.height,
      keptOriginal,
    }

    if (record && history.enabled) {
      history
        .add({
          id: job.id,
          createdAt: Date.now(),
          mode,
          name: file.name,
          outName: job.outName,
          from,
          to,
          inBytes: file.size,
          outBytes: out.size,
          width: result.width,
          height: result.height,
          blob: out,
          thumb: result.thumb,
        })
        .catch(() => {
          // Storage full or blocked: the result is still downloadable from this session.
        })
    }
    return finished
  }

  try {
    const finished = await run()
    if (record) update(job.id, finished)
    return finished
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Something went wrong with this file."
    if (record) update(job.id, { status: "error", error: message })
    return { ...job, status: "error", error: message } satisfies Job
  }
}

export function removeJob(id: string) {
  const job = jobs.find((j) => j.id === id)
  if (!job) return
  URL.revokeObjectURL(job.previewUrl)
  if (job.outUrl) URL.revokeObjectURL(job.outUrl)
  setJobs(jobs.filter((j) => j.id !== id))
}

export function clearJobs(mode: Mode) {
  jobs
    .filter(
      (j) => j.mode === mode && j.status !== "working" && j.status !== "queued"
    )
    .forEach((j) => removeJob(j.id))
}

export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const a = Object.assign(document.createElement("a"), {
    href: url,
    download: name,
  })
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export async function downloadZip(
  files: { name: string; blob: Blob }[],
  zipName: string
) {
  const names = dedupeNames(files.map((f) => f.name))
  const entries: AsyncZippable = {}
  // Images are already compressed: store them rather than deflating again.
  await Promise.all(
    files.map(
      async (f, i) =>
        (entries[names[i]] = [
          new Uint8Array(await f.blob.arrayBuffer()),
          { level: 0 },
        ])
    )
  )
  const data = await new Promise<Uint8Array>((resolve, reject) =>
    zip(entries, (err, out) => (err ? reject(err) : resolve(out)))
  )
  download(new Blob([data as BlobPart], { type: "application/zip" }), zipName)
}
