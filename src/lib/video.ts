import { useSyncExternalStore } from "react"
import type {
  VideoMessage,
  VideoRequest,
  VideoSettings,
} from "@/workers/video.worker"
import {
  VIDEO_FORMATS,
  mimeOf,
  outputName,
  videoFormatOf,
  type VideoFormat,
} from "./formats"
import { history } from "./history"

export type { VideoQuality, VideoSettings } from "@/workers/video.worker"

export interface VideoJob {
  id: string
  file: File
  from: string
  to: VideoFormat
  outName: string
  settings: VideoSettings
  status: "queued" | "working" | "done" | "error"
  /** 0–1 while working. */
  progress: number
  /** performance.now() when encoding started, for the time-left estimate. */
  startedAt?: number
  previewUrl: string
  thumb?: Blob
  thumbUrl?: string
  duration?: number
  out?: Blob
  outUrl?: string
  width?: number
  height?: number
  /** Same container and it came out bigger, so the original is handed back. */
  keptOriginal?: boolean
  audioDropped?: boolean
  /** Which try this is when the size limit needed more than one. */
  pass?: number
  /** Still over the size limit after the second try. */
  overTarget?: boolean
  error?: string
}

// ── Store ──────────────────────────────────────────────────────────────
let jobs: VideoJob[] = []
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((fn) => fn())

function setJobs(next: VideoJob[]) {
  jobs = next
  emit()
}

function update(id: string, patch: Partial<VideoJob>) {
  setJobs(jobs.map((job) => (job.id === id ? { ...job, ...patch } : job)))
}

const subscribe = (fn: () => void) => {
  listeners.add(fn)
  return () => void listeners.delete(fn)
}

export function useVideoJobs(): VideoJob[] {
  return useSyncExternalStore(
    subscribe,
    () => jobs,
    () => jobs
  )
}

// ── Queue ──────────────────────────────────────────────────────────────
// One video at a time: encoders (often the GPU's) are shared, so running two
// at once makes both slower. Each job gets a fresh worker that's terminated
// after, which is also how cancel works: nothing lingers.
let current: { id: string; worker: Worker } | null = null

// Closing the tab mid-encode throws the work away; ask first.
const guard = (e: BeforeUnloadEvent) => e.preventDefault()

function pump() {
  if (current) return
  // Jobs are listed newest first; work oldest first.
  const next = [...jobs].reverse().find((j) => j.status === "queued")
  if (!next) {
    window.removeEventListener("beforeunload", guard)
    return
  }
  window.addEventListener("beforeunload", guard)

  const worker = new Worker(
    new URL("../workers/video.worker.ts", import.meta.url),
    { type: "module" }
  )
  current = { id: next.id, worker }
  update(next.id, {
    status: "working",
    progress: 0,
    startedAt: performance.now(),
  })

  worker.onmessage = ({ data }: MessageEvent<VideoMessage>) => {
    switch (data.type) {
      case "meta":
        update(next.id, {
          duration: data.duration,
          thumb: data.thumb ?? undefined,
          thumbUrl: data.thumb ? URL.createObjectURL(data.thumb) : undefined,
        })
        break
      case "progress":
        update(next.id, { progress: data.progress })
        break
      case "retry":
        update(next.id, {
          pass: data.pass,
          progress: 0,
          startedAt: performance.now(),
        })
        break
      case "done":
        finish(next.id, data)
        settle()
        break
      case "error":
        update(next.id, { status: "error", error: data.error })
        settle()
        break
    }
  }
  worker.onerror = () => {
    update(next.id, {
      status: "error",
      error: "The video engine stopped unexpectedly. Reload and try again.",
    })
    settle()
  }
  worker.postMessage({
    file: next.file,
    to: next.to,
    sameContainer: sameContainer(next),
    settings: next.settings,
  } satisfies VideoRequest)
}

function settle() {
  current?.worker.terminate()
  current = null
  pump()
}

function finish(id: string, result: Extract<VideoMessage, { type: "done" }>) {
  const job = jobs.find((j) => j.id === id)
  if (!job) return
  const blob =
    result.buffer &&
    new Blob([result.buffer], { type: VIDEO_FORMATS[job.to].mime })
  const keptOriginal =
    !blob || (blob.size >= job.file.size && sameContainer(job))
  const out = keptOriginal ? job.file : blob

  update(id, {
    status: "done",
    progress: 1,
    out,
    outUrl: URL.createObjectURL(out),
    width: result.width,
    height: result.height,
    keptOriginal,
    audioDropped: result.audioDropped,
    overTarget: result.overTarget && !keptOriginal,
    pass: undefined,
  })

  if (history.enabled) {
    history
      .add({
        id,
        createdAt: Date.now(),
        mode: "video",
        name: job.file.name,
        outName: job.outName,
        from: job.from,
        to: job.to,
        inBytes: job.file.size,
        outBytes: out.size,
        width: result.width,
        height: result.height,
        blob: out,
        thumb: job.thumb,
        duration: job.duration,
      })
      .catch(() => {
        // Storage full or blocked: the result is still downloadable from this session.
      })
  }
}

const sameContainer = (job: VideoJob) => job.from === VIDEO_FORMATS[job.to].mime

const target = (file: File, settings: VideoSettings): VideoFormat =>
  settings.format === "original" ? videoFormatOf(mimeOf(file)) : settings.format

// ── Public API ─────────────────────────────────────────────────────────
export function addVideos(files: File[], settings: VideoSettings) {
  const added = files.map((file): VideoJob => ({
    id: crypto.randomUUID(),
    file,
    from: mimeOf(file),
    to: target(file, settings),
    outName: outputName(file.name, target(file, settings)),
    settings,
    status: "queued",
    progress: 0,
    previewUrl: URL.createObjectURL(file),
  }))
  setJobs([...added.reverse(), ...jobs])
  pump()
}

/** Stops a running or waiting video and drops it from the list. */
export function removeVideo(id: string) {
  const job = jobs.find((j) => j.id === id)
  if (!job) return
  for (const url of [job.previewUrl, job.thumbUrl, job.outUrl])
    if (url) URL.revokeObjectURL(url)
  setJobs(jobs.filter((j) => j.id !== id))
  if (current?.id === id) settle()
}

export function clearFinishedVideos() {
  jobs
    .filter((j) => j.status === "done" || j.status === "error")
    .forEach((j) => removeVideo(j.id))
}

/** Seconds left, once there's enough progress to guess from. */
export function timeLeft(job: VideoJob, now: number): number | null {
  if (job.status !== "working" || !job.startedAt) return null
  const elapsed = (now - job.startedAt) / 1000
  if (job.progress < 0.03 || elapsed < 2) return null
  return (elapsed * (1 - job.progress)) / job.progress
}
