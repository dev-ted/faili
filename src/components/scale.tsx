import * as React from "react"
import {
  FileInput,
  FileInputDropzone,
  FileInputTrigger,
} from "@ui-sdk/react/file-input"
import { DownloadIcon } from "lucide-react"
import { CountUp } from "@/components/count-up"
import { buttonVariants } from "@/components/ui/button"
import { download, process } from "@/lib/engine"
import {
  FORMATS,
  acceptFor,
  formatBytes,
  savedPercent,
  sourceLabel,
  type Format,
} from "@/lib/formats"
import { drawSample } from "@/lib/sample"

export interface Weighed {
  id: string
  name: string
  outName: string
  from: string
  to: Format
  inBytes: number
  outBytes: number
  width: number
  height: number
  ms: number
  out: Blob
  /** false for the built-in sample */
  own: boolean
}

type State =
  | { status: "working"; name: string; last: Weighed | null }
  | { status: "done"; result: Weighed }
  | { status: "error"; message: string; last: Weighed | null }

const lastOf = (state: State) =>
  state.status === "done" ? state.result : state.last

const AVIF = { format: "avif", quality: 50, maxEdge: null } as const

/** Runs one file through the real encoder, for the landing page. Nothing is saved. */
export function useWeigh() {
  const [state, setState] = React.useState<State>({
    status: "working",
    name: "sample.png",
    last: null,
  })
  const last = lastOf(state)

  const weigh = React.useCallback(async (file: File, own: boolean) => {
    setState((prev) => ({
      status: "working",
      name: file.name,
      last: lastOf(prev),
    }))
    const started = performance.now()
    const job = await process(file, "convert", AVIF, { record: false })
    if (!job?.out) {
      setState((prev) => ({
        status: "error",
        message: job?.error ?? "This file isn't an image faili can read.",
        last: lastOf(prev),
      }))
      return
    }
    setState({
      status: "done",
      result: {
        id: job.id,
        name: file.name,
        outName: job.outName,
        from: job.from,
        to: job.to,
        inBytes: file.size,
        outBytes: job.out.size,
        width: job.width ?? 0,
        height: job.height ?? 0,
        ms: performance.now() - started,
        out: job.out,
        own,
      },
    })
  }, [])

  React.useEffect(() => {
    drawSample().toBlob((png) => {
      if (png)
        void weigh(new File([png], "sample.png", { type: "image/png" }), false)
    }, "image/png")
  }, [weigh])

  return { state, last, weigh }
}

export function Scale({
  state,
  last,
  onFile,
}: ReturnType<typeof useWeigh> & { onFile: (file: File) => void }) {
  const result = last
  const ratio = result ? Math.max(0.015, result.outBytes / result.inBytes) : 1
  const [settled, setSettled] = React.useState(false)

  React.useEffect(() => {
    setSettled(false)
    if (!result) return
    const frame = requestAnimationFrame(() => setSettled(true))
    return () => cancelAnimationFrame(frame)
  }, [result?.id])

  const working = state.status === "working"

  return (
    <div className="overflow-hidden rounded-[20px] border border-line bg-surface shadow-card">
      <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-3 text-sm">
        <span className="truncate font-mono text-mist">
          {working ? state.name : (result?.name ?? "")}
        </span>
        <span aria-live="polite" className="shrink-0 text-mist">
          {working
            ? "Weighing in your browser…"
            : state.status === "error"
              ? ""
              : `Weighed in ${((result?.ms ?? 0) / 1000).toFixed(1)} s`}
        </span>
      </div>

      <div className="flex flex-col gap-8 px-5 pt-8 pb-6 sm:px-8">
        <div className="grid grid-cols-2 gap-4">
          <Reading
            label={result ? `Before, ${sourceLabel(result.from)}` : "Before"}
            value={result ? formatBytes(result.inBytes) : "…"}
            muted
          />
          <Reading
            label={result ? `After, ${FORMATS[result.to].label}` : "After"}
            value={
              result ? (
                <CountUp
                  key={result.id}
                  start={result.inBytes}
                  value={result.outBytes}
                  format={formatBytes}
                />
              ) : (
                "…"
              )
            }
          />
        </div>

        <div className="flex flex-col gap-2">
          <div className="h-3 overflow-hidden rounded-full bg-ink" />
          <div className="relative h-3 rounded-full bg-subtle">
            <div
              className="absolute inset-y-0 left-0 w-full origin-left rounded-full bg-teal transition-[transform,opacity] duration-900 ease-(--ease-in-out)"
              style={{
                transform: `scaleX(${settled ? ratio : 1})`,
                opacity: result ? 1 : 0,
              }}
            />
          </div>
          <div className="flex justify-between font-mono text-xs text-mist">
            <span>{result ? `${result.width}×${result.height} px` : ""}</span>
            <span className="text-teal-ink">
              {result
                ? `${savedPercent(result.inBytes, result.outBytes)}% lighter`
                : ""}
            </span>
          </div>
        </div>
      </div>

      <FileInput
        value={[]}
        accept={acceptFor("convert")}
        onValueChange={(files) => files.slice(0, 1).forEach(onFile)}
      >
        <FileInputDropzone className="flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-line bg-subtle/50 px-5 py-4 transition-colors duration-200 data-drag-accept:bg-teal/10 data-drag-reject:bg-danger/10 sm:px-8">
          <p className="text-sm text-mist">
            {state.status === "error" ? (
              <span className="text-danger">{state.message}</span>
            ) : (
              "Drop an image here to weigh your own. It stays on this device."
            )}
          </p>
          <div className="flex gap-2">
            {result?.own && !working && (
              <button
                type="button"
                onClick={() => download(result.out, result.outName)}
                className={buttonVariants({ variant: "ghost", size: "sm" })}
              >
                <DownloadIcon aria-hidden="true" />
                Download
              </button>
            )}
            <FileInputTrigger
              className={buttonVariants({ variant: "secondary", size: "sm" })}
            >
              Choose an image
            </FileInputTrigger>
          </div>
        </FileInputDropzone>
      </FileInput>
    </div>
  )
}

function Reading({
  label,
  value,
  muted,
}: {
  label: string
  value: React.ReactNode
  muted?: boolean
}) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-sm text-mist">{label}</span>
      <span
        className={`font-mono text-4xl font-medium tracking-[-0.04em] tabular-nums sm:text-6xl ${muted ? "text-mist" : "text-ink"}`}
      >
        {value}
      </span>
    </div>
  )
}

/** What just happened to the file, step by step. */
export function ProcessLog({ result }: { result: Weighed | null }) {
  const rows = result
    ? [
        [
          "read",
          `${result.name} from your device`,
          formatBytes(result.inBytes),
        ],
        ["decode", `${result.width}×${result.height} pixels, in this tab`, ""],
        [
          "encode",
          `${FORMATS[result.to].label} with libavif, quality 50`,
          formatBytes(result.outBytes),
        ],
        ["total", "start to finish", `${(result.ms / 1000).toFixed(2)} s`],
      ]
    : []

  return (
    <div className="overflow-hidden rounded-[20px] border border-white/10 bg-[#0a0a0a] font-mono text-sm text-[#fafafa]">
      <div className="flex items-center gap-1.5 border-b border-white/10 px-5 py-3">
        <span className="size-2.5 rounded-full bg-white/15" />
        <span className="size-2.5 rounded-full bg-white/15" />
        <span className="size-2.5 rounded-full bg-white/15" />
        <span className="ml-3 text-xs text-[#a3a3a3]">this tab</span>
        <span className="ml-auto flex items-center gap-1.5 text-xs text-[#a3a3a3]">
          <span className="size-1.5 animate-pulse rounded-full bg-[#2dd4bf]" />
          running locally
        </span>
      </div>
      <dl className="flex flex-col gap-3 p-5 sm:p-6">
        {rows.map(([step, detail, value], i) => (
          <div
            key={`${result?.id}-${step}`}
            style={{ animationDelay: `${i * 120}ms` }}
            className="grid animate-[faili-log-in_360ms_var(--ease-out)_both] grid-cols-[64px_1fr_auto] gap-3 sm:grid-cols-[80px_1fr_auto]"
          >
            <dt className="text-[#2dd4bf]">{step}</dt>
            <dd className="min-w-0 truncate text-[#a3a3a3]">{detail}</dd>
            <dd className="text-right tabular-nums">{value}</dd>
          </div>
        ))}
        <div
          key={`${result?.id}-network`}
          style={{ animationDelay: `${rows.length * 120 + 120}ms` }}
          className="mt-2 grid animate-[faili-log-in_360ms_var(--ease-out)_both] grid-cols-[64px_1fr_auto] gap-3 border-t border-dashed border-[#ff7a78]/40 pt-4 sm:grid-cols-[80px_1fr_auto]"
        >
          <dt className="text-[#ff7a78]">network</dt>
          <dd className="text-[#a3a3a3]">requests carrying your image</dd>
          <dd className="text-right text-[#ff7a78]">0</dd>
        </div>
      </dl>
    </div>
  )
}
