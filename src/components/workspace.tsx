import * as React from "react"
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
import { DownloadIcon, SquareSplitHorizontalIcon, XIcon } from "lucide-react"
import { Hint } from "@/components/ui/hint"
import { Button, buttonVariants } from "@/components/ui/button"
import { CompareDialog } from "@/components/compare-dialog"
import { Mark } from "@/components/logo"
import { SettingsPanel } from "@/components/settings-panel"
import {
  clearJobs,
  download,
  downloadZip,
  process,
  removeJob,
  useJobs,
  type Job,
} from "@/lib/engine"
import {
  FORMATS,
  MAX_FILES,
  acceptFor,
  formatBytes,
  savedPercent,
  sourceLabel,
  type Mode,
  type Settings,
} from "@/lib/formats"
import { cn } from "cn"

const saved: Record<Mode, Settings> = {
  convert: { format: "avif", quality: 50, maxEdge: null },
  optimize: { format: "original", quality: 75, maxEdge: null },
}

const COPY: Record<Mode, { title: string; lede: string; verb: string }> = {
  convert: {
    title: "Convert",
    lede: "Turn JPG, PNG, GIF, BMP, SVG, WebP and AVIF into the format you need.",
    verb: "Converting",
  },
  optimize: {
    title: "Optimize",
    lede: "Make JPG, PNG, WebP, AVIF and SVG files smaller and keep their format.",
    verb: "Optimizing",
  },
}

export const ROW =
  "grid grid-cols-[48px_minmax(0,1fr)_auto] items-center gap-x-4 md:grid-cols-[48px_minmax(0,1fr)_96px_96px_88px_auto]"

export function Workspace({ mode }: { mode: Mode }) {
  const [settings, setSettings] = React.useState(() => saved[mode])
  const [compare, setCompare] = React.useState<Job | null>(null)
  const [rejected, setRejected] = React.useState<FileRejection[]>([])
  const jobs = useJobs(mode)
  const copy = COPY[mode]

  const done = jobs.filter((j) => j.status === "done")
  const busy = jobs.some((j) => j.status === "queued" || j.status === "working")
  const inBytes = done.reduce((sum, j) => sum + j.file.size, 0)
  const outBytes = done.reduce((sum, j) => sum + (j.out?.size ?? 0), 0)
  const empty = jobs.length === 0

  const updateSettings = (next: Settings) => {
    saved[mode] = next
    setSettings(next)
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-10">
      <div className="flex min-w-0 flex-col gap-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="text-[40px] leading-none font-semibold tracking-[-0.04em]">
              {copy.title}
            </h1>
            <p className="text-mist">{copy.lede}</p>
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
          accept={acceptFor(mode)}
          onValueChange={(files) => {
            setRejected([])
            files.forEach((file) => void process(file, mode, settings))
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
                  ? "Drop images anywhere on this page"
                  : "Add more images"}
              </p>
              <p className="text-sm text-mist">
                Or paste them, up to {MAX_FILES} at a time. They're processed
                here and never uploaded.
              </p>
            </div>
            <FileInputTrigger
              className={buttonVariants({
                variant: empty ? "primary" : "secondary",
                size: "sm",
              })}
            >
              Choose images
            </FileInputTrigger>
          </FileInputDropzone>
        </FileInput>

        {rejected.length > 0 && (
          <p role="alert" className="text-sm text-danger">
            {rejectionNote(
              rejected,
              mode === "optimize"
                ? "Optimize can keep. Try Convert instead."
                : "faili can read yet."
            )}
          </p>
        )}

        {!empty && (
          <section aria-label="Files" className="flex flex-col">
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
              </span>
              <span className="text-right">Before</span>
              <span className="text-right">After</span>
              <span className="text-right">Change</span>
              <span className="w-[104px]" />
            </div>

            <ul className="divide-y divide-line">
              {jobs.map((job) => (
                <JobRow
                  key={job.id}
                  job={job}
                  verb={copy.verb}
                  onCompare={() => setCompare(job)}
                />
              ))}
            </ul>

            <div className="flex justify-end gap-2 border-t border-line pt-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => clearJobs(mode)}
                disabled={busy}
              >
                Clear list
              </Button>
              <Button
                size="sm"
                disabled={done.length < 2}
                onClick={() =>
                  void downloadZip(
                    done.map((j) => ({ name: j.outName, blob: j.out! })),
                    `faili-${mode}.zip`
                  )
                }
              >
                <DownloadIcon aria-hidden="true" />
                Download all as ZIP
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
        <SettingsPanel
          mode={mode}
          settings={settings}
          onChange={updateSettings}
        />
        <p className="mt-6 border-t border-line pt-4 text-xs text-mist">
          Settings apply to files you add next. Re-encoded files lose metadata
          like camera details and location.
        </p>
      </aside>

      <CompareDialog job={compare} onClose={() => setCompare(null)} />
    </div>
  )
}

function JobRow({
  job,
  verb,
  onCompare,
}: {
  job: Job
  verb: string
  onCompare: () => void
}) {
  const pending = job.status === "queued" || job.status === "working"
  const percent = job.out ? savedPercent(job.file.size, job.out.size) : 0

  return (
    <li className={cn(ROW, "py-3")}>
      <button
        type="button"
        onClick={onCompare}
        disabled={job.status !== "done"}
        aria-label={`Compare ${job.file.name}`}
        className="size-12 pressable overflow-hidden rounded-[10px] bg-subtle"
      >
        <img
          src={job.outUrl ?? job.previewUrl}
          alt=""
          className="size-full object-cover"
        />
      </button>

      <div className="flex min-w-0 flex-col gap-1">
        <p className="truncate text-sm font-medium" title={job.file.name}>
          {job.outName}
        </p>
        {job.status === "error" ? (
          <p className="text-sm text-danger">{job.error}</p>
        ) : pending ? (
          <Progress
            value={null}
            aria-label={`${verb} ${job.file.name}`}
            className="flex items-center gap-3"
          >
            <ProgressTrack className="relative h-1 w-full max-w-40 overflow-hidden rounded-full bg-subtle">
              <ProgressIndicator className="absolute inset-y-0 w-1/3 animate-[faili-indeterminate_1.1s_var(--ease-in-out)_infinite] rounded-full bg-teal" />
            </ProgressTrack>
            <span className="shrink-0 text-xs text-mist">
              {job.status === "queued" ? "Waiting" : `${verb}…`}
            </span>
          </Progress>
        ) : (
          <p className="flex flex-wrap gap-x-3 text-xs text-mist">
            <span>
              {sourceLabel(job.from)} to {FORMATS[job.to].label}
            </span>
            {job.width ? (
              <span className="font-mono">
                {job.width}×{job.height}
              </span>
            ) : null}
            {job.out && (
              <span className="font-mono md:hidden">
                {formatBytes(job.file.size)} → {formatBytes(job.out.size)}
              </span>
            )}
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
            <Hint label="Compare">
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={onCompare}
                aria-label={`Compare ${job.outName}`}
              >
                <SquareSplitHorizontalIcon aria-hidden="true" />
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
        <Hint label="Remove">
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => removeJob(job.id)}
            disabled={pending}
            aria-label={`Remove ${job.outName}`}
          >
            <XIcon aria-hidden="true" />
          </Button>
        </Hint>
      </div>
    </li>
  )
}

/** One line saying which files were skipped and why. `unreadable` finishes "N files aren't a format …". */
export function rejectionNote(rejected: FileRejection[], unreadable: string) {
  const extra = rejected.filter((r) => r.reasons.includes("too-many-files"))
  const wrongType = rejected.length - extra.length
  const notes: string[] = []
  if (extra.length > 0)
    notes.push(
      `${MAX_FILES} files at a time: ${extra.length} ${extra.length === 1 ? "was" : "were"} left out. Drop ${extra.length === 1 ? "it" : "them"} again once these finish.`
    )
  if (wrongType > 0)
    notes.push(
      `${wrongType === 1 ? "1 file isn't" : `${wrongType} files aren't`} a format ${unreadable}`
    )
  return notes.join(" ")
}
