import * as React from "react"
import { useBackClose } from "@/lib/use-back-close"
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ui-sdk/react/dialog"
import { Field, FieldDescription, FieldLabel } from "@ui-sdk/react/field"
import {
  FileInput,
  FileInputDropzone,
  FileInputTrigger,
  type FileRejection,
} from "@ui-sdk/react/file-input"
import {
  Progress,
  ProgressIndicator,
  ProgressTrack,
} from "@ui-sdk/react/progress"
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select"
import { Switch, SwitchThumb } from "@ui-sdk/react/switch"
import {
  CheckIcon,
  ChevronDownIcon,
  DownloadIcon,
  FilmIcon,
  PlayIcon,
  XIcon,
} from "lucide-react"
import { cn } from "cn"
import { Hint } from "@/components/ui/hint"
import { Button, buttonVariants } from "@/components/ui/button"
import { Mark } from "@/components/logo"
import { StateCard } from "@/components/states"
import { ROW, rejectionNote } from "@/components/workspace"
import { download } from "@/lib/engine"
import {
  MAX_FILES,
  VIDEO_ACCEPT,
  formatBytes,
  formatDuration,
  formatLabel,
  savedPercent,
  sourceLabel,
} from "@/lib/formats"
import {
  addVideos,
  clearFinishedVideos,
  removeVideo,
  timeLeft,
  useVideoJobs,
  type VideoJob,
  type VideoQuality,
  type VideoSettings,
} from "@/lib/video"

// Kept for the session, like the image settings.
let saved: VideoSettings = {
  format: "original",
  quality: "medium",
  shortSide: 1080,
  audio: true,
  targetBytes: null,
}

const noop = () => () => {}

export function VideoWorkspace() {
  const [settings, setSettings] = React.useState(saved)
  const [preview, setPreview] = React.useState<VideoJob | null>(null)
  const [rejected, setRejected] = React.useState<FileRejection[]>([])
  const jobs = useVideoJobs()
  const supported = React.useSyncExternalStore(
    noop,
    () => typeof VideoEncoder === "function",
    () => true
  )

  const done = jobs.filter((j) => j.status === "done")
  const inBytes = done.reduce((sum, j) => sum + j.file.size, 0)
  const outBytes = done.reduce((sum, j) => sum + (j.out?.size ?? 0), 0)
  const empty = jobs.length === 0
  const waiting = jobs.filter((j) => j.status === "queued").length

  const updateSettings = (next: VideoSettings) => {
    saved = next
    setSettings(next)
  }

  if (!supported)
    return (
      <div className="mx-auto max-w-lg py-10">
        <StateCard tone="error" title="This browser can't encode video">
          faili makes videos with the browser's built-in video encoder, and this
          one doesn't have it. Try a current Chrome, Edge or Safari, or Firefox
          on a computer.
        </StateCard>
      </div>
    )

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-10">
      <div className="flex min-w-0 flex-col gap-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="text-[40px] leading-none font-semibold tracking-[-0.04em]">
              Compress video
            </h1>
            <p className="text-mist">
              Make videos smaller by quality, or to fit a size limit. Encoded on
              this device, never uploaded.
            </p>
          </div>
          {done.length > 0 && (
            <dl className="flex gap-6 text-right">
              <div>
                <dt className="text-xs text-mist">Before</dt>
                <dd className="font-mono text-lg text-mist tabular-nums">
                  {formatBytes(inBytes)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-mist">After</dt>
                <dd className="font-mono text-lg tabular-nums">
                  {formatBytes(outBytes)}
                </dd>
              </div>
            </dl>
          )}
        </header>

        <FileInput
          multiple
          maxFiles={MAX_FILES}
          value={[]}
          accept={VIDEO_ACCEPT}
          onValueChange={(files) => {
            setRejected([])
            if (files.length) addVideos([...files], settings)
          }}
          onReject={setRejected}
        >
          <FileInputDropzone
            target="document"
            pasteTarget="document"
            className={cn(
              "group flex rounded-[14px] border-2 border-dashed border-line transition-colors duration-200 data-drag-accept:border-teal data-drag-accept:bg-teal/5 data-drag-reject:border-danger",
              empty
                ? "min-h-72 flex-col items-center justify-center gap-4 p-8 text-center"
                : "flex-wrap items-center justify-between gap-3 px-5 py-4"
            )}
          >
            {empty && (
              <Mark className="size-12 text-ink transition-transform duration-200 ease-(--ease-out) group-data-drag-accept:-translate-y-1" />
            )}
            <div className="flex flex-col gap-1">
              <p className={cn("font-medium", empty && "text-lg")}>
                {empty
                  ? "Drop videos anywhere on this page"
                  : "Add more videos"}
              </p>
              <p className="text-sm text-mist">
                MP4, MOV, WebM or MKV, up to {MAX_FILES} at a time. They're
                encoded here and never uploaded.
              </p>
            </div>
            <FileInputTrigger
              className={buttonVariants({
                variant: empty ? "primary" : "secondary",
                size: "sm",
              })}
            >
              Choose videos
            </FileInputTrigger>
          </FileInputDropzone>
        </FileInput>

        {rejected.length > 0 && (
          <p role="alert" className="text-sm text-danger">
            {rejectionNote(rejected, "the Video page can open.")}
          </p>
        )}

        {!empty && (
          <section aria-label="Videos" className="flex flex-col">
            <div
              className={cn(
                ROW,
                "border-b border-line pb-2 text-xs text-mist max-md:hidden"
              )}
              aria-hidden="true"
            >
              <span />
              <span>
                {done.length} of {jobs.length} done
                {waiting > 0 && `, ${waiting} waiting`}
              </span>
              <span className="text-right">Before</span>
              <span className="text-right">After</span>
              <span className="text-right">Change</span>
              <span className="w-[104px]" />
            </div>

            <ul className="divide-y divide-line">
              {jobs.map((job) => (
                <VideoRow
                  key={job.id}
                  job={job}
                  onPreview={() => setPreview(job)}
                />
              ))}
            </ul>

            <div className="flex justify-end gap-2 border-t border-line pt-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={clearFinishedVideos}
                disabled={jobs.every(
                  (j) => j.status === "queued" || j.status === "working"
                )}
              >
                Clear finished
              </Button>
              <Button
                size="sm"
                disabled={done.length === 0}
                onClick={() =>
                  // Videos are too big to zip in memory; the browser may ask once to allow several downloads.
                  done.forEach((j, i) =>
                    setTimeout(() => download(j.out!, j.outName), i * 400)
                  )
                }
              >
                <DownloadIcon aria-hidden="true" />
                Download all
              </Button>
            </div>
          </section>
        )}
      </div>

      <aside
        aria-label="Output settings"
        className="h-fit border-line lg:sticky lg:top-24 lg:border-l lg:pl-8"
      >
        <h2 className="mb-5 text-sm font-medium text-mist">Output</h2>
        <VideoSettingsPanel settings={settings} onChange={updateSettings} />
        <p className="mt-6 border-t border-line pt-4 text-xs text-mist">
          Settings apply to videos you add next. Videos are encoded one at a
          time, on your device's video hardware when it has some.
        </p>
      </aside>

      <VideoDialog job={preview} onClose={() => setPreview(null)} />
    </div>
  )
}

// ── Row ────────────────────────────────────────────────────────────────
function VideoRow({
  job,
  onPreview,
}: {
  job: VideoJob
  onPreview: () => void
}) {
  const pending = job.status === "queued" || job.status === "working"
  const percent = job.out ? savedPercent(job.file.size, job.out.size) : 0

  return (
    <li className={cn(ROW, "py-3")}>
      <button
        type="button"
        onClick={onPreview}
        disabled={job.status !== "done"}
        aria-label={`Play ${job.outName}`}
        className="group/thumb relative grid size-12 pressable place-items-center overflow-hidden rounded-[10px] bg-subtle text-mist"
      >
        {job.thumbUrl ? (
          <img
            src={job.thumbUrl}
            alt=""
            className="absolute inset-0 size-full object-cover"
          />
        ) : (
          <FilmIcon className="size-5" strokeWidth={1.75} aria-hidden="true" />
        )}
        {job.status === "done" && (
          <span className="absolute inset-0 grid place-items-center bg-black/25 text-white opacity-0 transition-opacity duration-150 group-hover/thumb:opacity-100">
            <PlayIcon className="size-4 fill-current" aria-hidden="true" />
          </span>
        )}
      </button>

      <div className="flex min-w-0 flex-col gap-1">
        <p className="truncate text-sm font-medium" title={job.file.name}>
          {job.outName}
        </p>
        {job.status === "error" ? (
          <p className="text-sm text-danger">{job.error}</p>
        ) : pending ? (
          <JobProgress job={job} />
        ) : (
          <p className="flex flex-wrap gap-x-3 text-xs text-mist">
            <span>
              {sourceLabel(job.from)} to {formatLabel(job.to)}
            </span>
            {job.width ? (
              <span className="font-mono">
                {job.width}×{job.height}
              </span>
            ) : null}
            {job.duration ? (
              <span className="font-mono">{formatDuration(job.duration)}</span>
            ) : null}
            {job.out && (
              <span className="font-mono md:hidden">
                {formatBytes(job.file.size)} → {formatBytes(job.out.size)}
              </span>
            )}
            {job.keptOriginal ? (
              <span>
                {job.settings.targetBytes &&
                job.file.size <= job.settings.targetBytes
                  ? `Already under ${formatBytes(job.settings.targetBytes)}, original kept`
                  : "Already lean, original kept"}
              </span>
            ) : job.settings.targetBytes && !job.overTarget ? (
              <span className="text-teal-ink">
                Under {formatBytes(job.settings.targetBytes)}
              </span>
            ) : null}
            {job.overTarget && (
              <span className="text-warning">
                Still over {formatBytes(job.settings.targetBytes ?? 0)}. Try a
                lower resolution.
              </span>
            )}
            {!job.keptOriginal && !job.settings.targetBytes && percent < 0 && (
              <span className="text-warning">
                Came out bigger. Try Smallest or a lower resolution.
              </span>
            )}
            {job.audioDropped && (
              <span className="text-warning">
                No sound: this browser can't encode it
              </span>
            )}
            {!job.settings.audio && <span>Sound removed</span>}
          </p>
        )}
      </div>

      <span className="text-right font-mono text-sm text-mist tabular-nums max-md:hidden">
        {formatBytes(job.file.size)}
      </span>
      <span className="text-right font-mono text-sm tabular-nums max-md:hidden">
        {job.out ? formatBytes(job.out.size) : ""}
      </span>
      <span
        className={cn(
          "text-right font-mono text-sm tabular-nums max-md:hidden",
          job.keptOriginal
            ? "text-mist"
            : percent > 0
              ? "text-teal-ink"
              : "text-warning"
        )}
      >
        {job.status !== "done"
          ? ""
          : job.keptOriginal
            ? "kept"
            : percent > 0
              ? `−${percent}%`
              : `+${-percent}%`}
      </span>

      <div className="flex w-[104px] justify-end">
        {job.status === "done" && (
          <>
            <Hint label="Play">
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={onPreview}
                aria-label={`Play ${job.outName}`}
              >
                <PlayIcon aria-hidden="true" />
              </Button>
            </Hint>
            <Hint label="Download">
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => download(job.out!, job.outName)}
                aria-label={`Download ${job.outName}`}
              >
                <DownloadIcon aria-hidden="true" />
              </Button>
            </Hint>
          </>
        )}
        <Hint label={pending ? "Cancel" : "Remove"}>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => removeVideo(job.id)}
            aria-label={`${pending ? "Cancel" : "Remove"} ${job.outName}`}
          >
            <XIcon aria-hidden="true" />
          </Button>
        </Hint>
      </div>
    </li>
  )
}

function JobProgress({ job }: { job: VideoJob }) {
  const reading = job.status === "working" && job.progress === 0
  const value = Math.round(job.progress * 100)
  // Every progress tick re-renders this row, so reading the clock here keeps it current.
  const left = timeLeft(job, performance.now())

  return (
    <Progress
      value={job.status === "working" && !reading ? value : null}
      aria-label={`Encoding ${job.file.name}`}
      className="flex items-center gap-3"
    >
      <ProgressTrack className="relative h-1 w-full max-w-40 overflow-hidden rounded-full bg-subtle">
        {job.status === "working" &&
          (reading ? (
            <ProgressIndicator className="absolute inset-y-0 w-1/3 animate-[faili-indeterminate_1.1s_var(--ease-in-out)_infinite] rounded-full bg-teal" />
          ) : (
            <ProgressIndicator className="absolute inset-y-0 rounded-full bg-teal transition-[width] duration-150 ease-linear" />
          ))}
      </ProgressTrack>
      <span className="shrink-0 text-xs text-mist">
        {job.status === "queued" ? (
          "Waiting"
        ) : reading ? (
          "Reading video…"
        ) : (
          <>
            {job.pass && (
              <span>
                {`Pass ${job.pass} to fit ${formatBytes(job.settings.targetBytes ?? 0)}, `}
              </span>
            )}
            <span className="font-mono tabular-nums">{value}%</span>
            {left !== null && <span>, {aboutLeft(left)}</span>}
          </>
        )}
      </span>
    </Progress>
  )
}

/** Coarse on purpose: a countdown that jumps around reads as broken. */
function aboutLeft(seconds: number) {
  if (seconds < 5) return "a few seconds left"
  if (seconds < 60) return `about ${Math.round(seconds / 5) * 5} s left`
  const minutes = Math.round(seconds / 60)
  return `about ${minutes} min left`
}

// ── Settings ───────────────────────────────────────────────────────────
const OUTPUTS: {
  value: VideoSettings["format"]
  label: string
  hint: string
}[] = [
  {
    value: "original",
    label: "Keep",
    hint: "Each video keeps its format, and its codec when it can: a MOV stays a MOV.",
  },
  {
    value: "mp4",
    label: "MP4",
    hint: "Plays everywhere: phones, chats, editors.",
  },
  {
    value: "webm",
    label: "WebM",
    hint: "Made for the web. Some apps, like iMessage, won't play it.",
  },
]

const MB = 1_000_000
const SIZE_PRESETS = [10, 25, 50, 100]

const QUALITIES: { value: VideoQuality; label: string; hint: string }[] = [
  {
    value: "low",
    label: "Smallest",
    hint: "For chats and quick shares. Fast motion gets soft.",
  },
  {
    value: "medium",
    label: "Balanced",
    hint: "Close to the original at a fraction of the size.",
  },
  {
    value: "high",
    label: "Sharp",
    hint: "Bigger files, for footage you'll edit or keep.",
  },
]

const SIZES = [
  { value: "original", label: "Keep original size" },
  { value: "2160", label: "2160p (4K)" },
  { value: "1440", label: "1440p" },
  { value: "1080", label: "1080p (Full HD)" },
  { value: "720", label: "720p" },
  { value: "480", label: "480p" },
]

const SEGMENTED = "relative isolate grid rounded-full bg-subtle p-1"
const INDICATOR =
  "absolute top-(--segmented-control-indicator-top) left-(--segmented-control-indicator-left) -z-10 h-(--segmented-control-indicator-height) w-(--segmented-control-indicator-width) rounded-full bg-surface shadow-card transition-[left,width] duration-200 ease-(--ease-out) not-data-visible:hidden data-[activation-direction=none]:transition-none dark:bg-[#404040]"
const SEGMENT =
  "h-8 rounded-full text-sm font-medium text-mist transition-colors data-checked:text-ink"

function VideoSettingsPanel({
  settings,
  onChange,
}: {
  settings: VideoSettings
  onChange: (next: VideoSettings) => void
}) {
  const set = (patch: Partial<VideoSettings>) =>
    onChange({ ...settings, ...patch })
  // Switching to Quality and back remembers the size you'd picked.
  const lastTarget = React.useRef(settings.targetBytes ?? 25 * MB)

  return (
    <div className="flex flex-col gap-6">
      <Field className="flex flex-col gap-2">
        <FieldLabel className="text-sm font-medium">Save as</FieldLabel>
        <SegmentedControl
          value={settings.format}
          onValueChange={(format) => format && set({ format })}
          className={cn(SEGMENTED, "grid-cols-3")}
        >
          <SegmentedControlIndicator className={INDICATOR} />
          {OUTPUTS.map((o) => (
            <SegmentedControlItem
              key={o.value}
              value={o.value}
              className={SEGMENT}
            >
              {o.label}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
        <FieldDescription className="text-sm text-mist">
          {OUTPUTS.find((o) => o.value === settings.format)?.hint}
        </FieldDescription>
      </Field>

      <Field className="flex flex-col gap-2">
        <FieldLabel className="text-sm font-medium">Aim for</FieldLabel>
        <SegmentedControl
          value={settings.targetBytes ? "size" : "quality"}
          onValueChange={(goal) =>
            goal &&
            set({ targetBytes: goal === "size" ? lastTarget.current : null })
          }
          className={cn(SEGMENTED, "grid-cols-2")}
        >
          <SegmentedControlIndicator className={INDICATOR} />
          <SegmentedControlItem value="quality" className={SEGMENT}>
            Quality
          </SegmentedControlItem>
          <SegmentedControlItem value="size" className={SEGMENT}>
            File size
          </SegmentedControlItem>
        </SegmentedControl>
      </Field>

      {settings.targetBytes ? (
        <SizeTarget
          bytes={settings.targetBytes}
          onChange={(targetBytes) => {
            lastTarget.current = targetBytes
            set({ targetBytes })
          }}
        />
      ) : (
        <Field className="flex flex-col gap-2">
          <FieldLabel className="text-sm font-medium">Quality</FieldLabel>
          <SegmentedControl
            value={settings.quality}
            onValueChange={(quality) => quality && set({ quality })}
            className={cn(SEGMENTED, "grid-cols-3")}
          >
            <SegmentedControlIndicator className={INDICATOR} />
            {QUALITIES.map((q) => (
              <SegmentedControlItem
                key={q.value}
                value={q.value}
                className={SEGMENT}
              >
                {q.label}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
          <FieldDescription className="text-sm text-mist">
            {QUALITIES.find((q) => q.value === settings.quality)?.hint}
          </FieldDescription>
        </Field>
      )}

      <Field className="flex flex-col gap-2">
        <FieldLabel className="text-sm font-medium">Resolution</FieldLabel>
        <Select
          items={SIZES}
          value={settings.shortSide ? String(settings.shortSide) : "original"}
          onValueChange={(value) =>
            set({
              shortSide: value === "original" || !value ? null : Number(value),
            })
          }
        >
          <SelectTrigger className="flex h-10 w-full items-center justify-between rounded-[10px] border border-line bg-surface px-3 text-sm transition-colors hover:bg-subtle data-open:bg-subtle">
            <SelectValue />
            <ChevronDownIcon className="size-4 text-mist" aria-hidden="true" />
          </SelectTrigger>
          <SelectContent className="z-50 min-w-(--anchor-width) origin-(--transform-origin) rounded-[14px] border border-line bg-surface p-1 shadow-[0_8px_32px_rgb(0_0_0/0.12)] transition-[opacity,scale] duration-150 ease-(--ease-out) data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0">
            {SIZES.map((size) => (
              <SelectItem
                key={size.value}
                value={size.value}
                className="flex h-9 cursor-pointer items-center justify-between gap-6 rounded-[10px] px-3 text-sm outline-none data-highlighted:bg-subtle"
              >
                {size.label}
                <SelectItemIndicator>
                  <CheckIcon
                    className="size-4 text-teal-ink"
                    aria-hidden="true"
                  />
                </SelectItemIndicator>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <FieldDescription className="text-sm text-mist">
          {settings.targetBytes
            ? "The most it will use. Long videos may go lower to fit the size."
            : "Works for portrait clips too. Smaller videos are never scaled up."}
        </FieldDescription>
      </Field>

      <Field className="flex items-center justify-between gap-3">
        <FieldLabel className="text-sm font-medium">Keep sound</FieldLabel>
        <Switch
          checked={settings.audio}
          onCheckedChange={(audio) => set({ audio })}
          className="relative h-6 w-10 shrink-0 rounded-full bg-line transition-colors duration-200 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-teal data-checked:bg-teal"
        >
          <SwitchThumb className="absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow-sm transition-transform duration-200 ease-(--ease-out) data-checked:translate-x-4" />
        </Switch>
      </Field>
    </div>
  )
}

// ── Preview ────────────────────────────────────────────────────────────
function VideoDialog({
  job,
  onClose,
}: {
  job: VideoJob | null
  onClose: () => void
}) {
  useBackClose(!!job, onClose)
  return (
    <Dialog open={!!job} onOpenChange={(open) => !open && onClose()}>
      <DialogBackdrop className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px] transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0" />
      <DialogContent className="fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-32px)] w-[min(1100px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-[20px] border border-line bg-surface shadow-[0_24px_80px_rgb(0_0_0/0.25)] transition-[opacity,scale] duration-200 ease-(--ease-out) data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0">
        {job?.out && job.outUrl && <Player key={job.id} job={job} />}
      </DialogContent>
    </Dialog>
  )
}

function Player({ job }: { job: VideoJob }) {
  const [view, setView] = React.useState<"after" | "before">("after")
  const [failed, setFailed] = React.useState(false)
  const video = React.useRef<HTMLVideoElement>(null)
  // Switching between result and original keeps your place and play state.
  const resume = React.useRef<{ time: number; playing: boolean } | null>(null)
  const percent = savedPercent(job.file.size, job.out!.size)

  const switchTo = (next: "after" | "before") => {
    const v = video.current
    resume.current = v ? { time: v.currentTime, playing: !v.paused } : null
    setFailed(false)
    setView(next)
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-b border-line px-5 py-3">
        <div className="min-w-0">
          <DialogTitle className="truncate font-medium">
            {job.outName}
          </DialogTitle>
          <DialogDescription className="font-mono text-sm text-mist">
            {formatBytes(job.file.size)} → {formatBytes(job.out!.size)}
            {percent > 0 && ` (−${percent}%)`}
          </DialogDescription>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {!job.keptOriginal && (
            <SegmentedControl
              value={view}
              onValueChange={(next) => next && switchTo(next)}
              aria-label="Show"
              className={cn(SEGMENTED, "grid-cols-2")}
            >
              <SegmentedControlIndicator className={INDICATOR} />
              <SegmentedControlItem
                value="after"
                className={cn(SEGMENT, "px-3")}
              >
                Result
              </SegmentedControlItem>
              <SegmentedControlItem
                value="before"
                className={cn(SEGMENT, "px-3")}
              >
                Original
              </SegmentedControlItem>
            </SegmentedControl>
          )}
          <Button size="sm" onClick={() => download(job.out!, job.outName)}>
            <DownloadIcon aria-hidden="true" />
            Download
          </Button>
          <Hint label="Close">
            <DialogClose
              className="grid size-8 pressable place-items-center rounded-full hover:bg-subtle"
              aria-label="Close"
            >
              <XIcon className="size-4" aria-hidden="true" />
            </DialogClose>
          </Hint>
        </div>
      </div>
      <div className="relative grid place-items-center bg-black">
        <video
          ref={video}
          src={view === "after" ? job.outUrl : job.previewUrl}
          poster={job.thumbUrl}
          controls
          playsInline
          className="h-[min(70dvh,720px)] w-full object-contain"
          onLoadedMetadata={(e) => {
            const v = e.currentTarget
            const r = resume.current
            if (r) v.currentTime = r.time
            // Opening plays the result; switching keeps whatever you were doing.
            if (!r || r.playing) void v.play().catch(() => {})
          }}
          onError={() => setFailed(true)}
        />
        {failed && (
          <p className="absolute inset-x-4 bottom-16 rounded-[10px] bg-black/70 px-3 py-2 text-center text-sm text-white">
            {view === "before"
              ? "This browser can't play the original file here, but the result is fine."
              : "This browser can't play this file. Download it to watch it in another app."}
          </p>
        )}
      </div>
    </>
  )
}

function SizeTarget({
  bytes,
  onChange,
}: {
  bytes: number
  onChange: (bytes: number) => void
}) {
  // Typed text lives here so the field can be empty mid-edit.
  const [text, setText] = React.useState(String(bytes / MB))
  const id = React.useId()

  const commit = (mb: number) => {
    setText(String(mb))
    onChange(Math.round(mb * MB))
  }

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-medium">
        Fit under
      </label>
      <div className="flex flex-wrap gap-1.5">
        {SIZE_PRESETS.map((mb) => (
          <button
            key={mb}
            type="button"
            onClick={() => commit(mb)}
            aria-pressed={bytes === mb * MB}
            className="h-8 pressable rounded-full border border-line px-3 font-mono text-sm text-mist transition-colors hover:text-ink aria-pressed:border-teal aria-pressed:bg-teal/10 aria-pressed:text-ink"
          >
            {mb} MB
          </button>
        ))}
      </div>
      <div className="flex h-10 items-center rounded-[10px] border border-line bg-surface pr-3 transition-colors focus-within:border-teal">
        <input
          id={id}
          type="number"
          inputMode="decimal"
          min={1}
          step="any"
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            const mb = Number(e.target.value)
            if (mb >= 1) onChange(Math.round(mb * MB))
          }}
          onBlur={() => setText(String(bytes / MB))}
          className="h-full min-w-0 flex-1 rounded-[10px] bg-transparent px-3 font-mono text-sm outline-none"
        />
        <span className="text-sm text-mist">MB</span>
      </div>
      <p className="text-sm text-mist">
        Each video lands just under this. 10 MB fits Discord, 25 MB most email.
        Longer videos drop resolution to stay sharp.
      </p>
    </div>
  )
}
