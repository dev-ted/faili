import * as React from "react"
import { HISTORY, seo } from "@/lib/seo"
import { Link, createFileRoute } from "@tanstack/react-router"
import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@ui-sdk/react/alert-dialog"
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@ui-sdk/react/dialog"
import { Switch, SwitchThumb } from "@ui-sdk/react/switch"
import {
  CheckIcon,
  DownloadIcon,
  FilmIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react"
import { cn } from "cn"
import { Hint } from "@/components/ui/hint"
import { Button, buttonVariants } from "@/components/ui/button"
import { download, downloadZip } from "@/lib/engine"
import {
  formatBytes,
  formatDuration,
  formatLabel,
  savedPercent,
  sourceLabel,
} from "@/lib/formats"
import { history, type HistoryEntry } from "@/lib/history"
import { useHistory } from "@/lib/use-history"
import { useBackClose } from "@/lib/use-back-close"
import { StateCard } from "@/components/states"

export const Route = createFileRoute("/app/history")({
  head: () => seo(HISTORY),
  component: HistoryPage,
})

const dateFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeStyle: "short",
})

function HistoryPage() {
  const { entries, enabled, usage, blocked } = useHistory()
  const [selected, setSelected] = React.useState<ReadonlySet<string>>(
    () => new Set()
  )
  const total =
    entries?.reduce((sum, e) => sum + (e.inBytes - e.outBytes), 0) ?? 0
  // Derived, so entries deleted elsewhere drop out of the selection on their own.
  const chosen = entries?.filter((e) => selected.has(e.id)) ?? []
  const chosenBytes = chosen.reduce((sum, e) => sum + e.outBytes, 0)
  const allChosen = !!entries?.length && chosen.length === entries.length

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev)
      if (!next.delete(id)) next.add(id)
      return next
    })
  const selectAll = () =>
    setSelected(allChosen ? new Set() : new Set(entries?.map((e) => e.id)))

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-[40px] leading-none font-semibold tracking-[-0.04em]">
            History
          </h1>
          <p className="max-w-[65ch] text-mist">
            Results are kept in this browser only, so you can download them
            again later. Clearing your browser data removes them.
          </p>
        </div>
        <label className="flex items-center gap-3 text-sm">
          Keep history on this device
          <Switch
            aria-label="Keep history on this device"
            checked={enabled}
            onCheckedChange={(on) => (history.enabled = on)}
            className="relative h-6 w-10 shrink-0 rounded-full bg-line transition-colors duration-200 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-teal data-checked:bg-teal"
          >
            <SwitchThumb className="absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow-sm transition-transform duration-200 ease-(--ease-out) data-checked:translate-x-4" />
          </Switch>
        </label>
      </header>

      {entries && entries.length > 0 && (
        <div
          className={cn(
            "sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-20 -mx-3 flex min-h-14 flex-wrap items-center justify-between gap-3 px-3 py-2 transition-colors duration-200",
            // Always opaque: cards scroll underneath it once it's pinned.
            chosen.length > 0
              ? "rounded-[14px] bg-surface shadow-card"
              : "bg-paper"
          )}
        >
          <div className="flex items-center gap-3">
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <SelectBox
                checked={allChosen}
                mixed={chosen.length > 0 && !allChosen}
                onChange={selectAll}
                label="Select all"
              />
              <span className="max-sm:sr-only">Select all</span>
            </label>
            {chosen.length > 0 ? (
              <p className="text-sm" aria-live="polite">
                {chosen.length} selected,{" "}
                <span className="font-mono">{formatBytes(chosenBytes)}</span>
              </p>
            ) : (
              <p className="text-sm text-mist">
                {entries.length} {entries.length === 1 ? "file" : "files"},{" "}
                <span className="font-mono text-ink">
                  {formatBytes(Math.max(0, total))}
                </span>{" "}
                saved
                {usage !== null && (
                  <span className="max-md:hidden">
                    , using{" "}
                    <span className="font-mono">{formatBytes(usage)}</span> of
                    browser storage
                  </span>
                )}
              </p>
            )}
          </div>
          {chosen.length > 0 ? (
            <div className="flex gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelected(new Set())}
              >
                Cancel
              </Button>
              <ConfirmDelete
                trigger={
                  <>
                    <Trash2Icon aria-hidden="true" />
                    Delete {chosen.length}
                  </>
                }
                title={`Delete ${chosen.length} ${chosen.length === 1 ? "file" : "files"}?`}
                confirm="Delete"
                onConfirm={async () => {
                  await history.removeMany(chosen.map((e) => e.id))
                  setSelected(new Set())
                }}
              >
                They're removed from this browser. Files you already downloaded
                are not affected. This can't be undone.
              </ConfirmDelete>
              <Button
                size="sm"
                onClick={() => downloadAll(chosen, "faili-selection.zip")}
              >
                <DownloadIcon aria-hidden="true" />
                Download {chosen.length}
              </Button>
            </div>
          ) : (
            <div className="flex gap-2">
              <ConfirmDelete
                trigger="Clear history"
                title="Clear history?"
                confirm="Clear history"
                onConfirm={() => history.clear()}
              >
                Every saved result is deleted from this browser. Files you
                already downloaded are not affected. This can't be undone.
              </ConfirmDelete>
              <Button
                size="sm"
                onClick={() => downloadAll(entries, "faili-history.zip")}
              >
                <DownloadIcon aria-hidden="true" />
                Download all
              </Button>
            </div>
          )}
        </div>
      )}

      {entries === null ? null : entries.length === 0 ? (
        <div className="mx-auto w-full max-w-md py-6">
          {blocked ? (
            <StateCard tone="error" title="This browser is blocking storage">
              History needs the browser's own storage, and this window refuses
              it. Private windows and some privacy settings do this. Converting
              still works; results just can't be kept here.
            </StateCard>
          ) : enabled ? (
            <StateCard
              title="Nothing kept yet"
              actions={
                <>
                  <Link to="/app" className={buttonVariants({ size: "sm" })}>
                    Convert images
                  </Link>
                  <Link
                    to="/app/optimize"
                    className={buttonVariants({
                      variant: "secondary",
                      size: "sm",
                    })}
                  >
                    Optimize images
                  </Link>
                </>
              }
            >
              Every file you convert, optimize or compress lands here, stored in
              this browser only, so you can download it again later.
            </StateCard>
          ) : (
            <StateCard
              tone="off"
              title="History is switched off"
              actions={
                <Button size="sm" onClick={() => (history.enabled = true)}>
                  Turn history on
                </Button>
              }
            >
              New results aren't being kept. Your files are still processed on
              this device either way.
            </StateCard>
          )}
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {entries.map((entry) => (
            <HistoryCard
              key={entry.id}
              entry={entry}
              selected={selected.has(entry.id)}
              onToggle={() => toggle(entry.id)}
            />
          ))}
        </ul>
      )}
    </div>
  )
}

// Zipping happens in memory, which is fine for images but not for a pile of videos.
const ZIP_LIMIT = 500_000_000

function downloadAll(entries: HistoryEntry[], zipName: string) {
  const files = entries.map((e) => ({ name: e.outName, blob: e.blob }))
  if (files.length === 1) return download(files[0].blob, files[0].name)
  if (files.reduce((sum, f) => sum + f.blob.size, 0) <= ZIP_LIMIT)
    return void downloadZip(files, zipName)
  // The browser may ask once to allow several downloads.
  files.forEach((f, i) => setTimeout(() => download(f.blob, f.name), i * 400))
}

function HistoryCard({
  entry,
  selected,
  onToggle,
}: {
  entry: HistoryEntry
  selected: boolean
  onToggle: () => void
}) {
  const [thumb, setThumb] = React.useState<string>()
  React.useEffect(() => {
    if (!entry.thumb) return
    const url = URL.createObjectURL(entry.thumb)
    setThumb(url)
    return () => URL.revokeObjectURL(url)
  }, [entry.thumb])
  const percent = savedPercent(entry.inBytes, entry.outBytes)

  return (
    <li
      className={cn(
        "relative flex gap-3 rounded-[14px] border bg-surface p-3 shadow-card transition-[border-color,box-shadow] duration-150",
        selected
          ? "border-teal shadow-[0_0_0_3px_color-mix(in_oklab,var(--teal)_20%,transparent)]"
          : "border-line"
      )}
    >
      <span className="absolute top-2 left-2 z-10">
        <SelectBox
          checked={selected}
          onChange={onToggle}
          label={`Select ${entry.outName}`}
        />
      </span>
      <PreviewDialog
        entry={entry}
        triggerClassName="relative grid size-20 shrink-0 cursor-zoom-in place-items-center overflow-hidden rounded-[10px] border border-line bg-subtle text-mist transition-[filter] duration-150 hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal"
      >
        {thumb ? (
          <img src={thumb} alt="" className="size-full object-cover" />
        ) : (
          entry.mode === "video" && (
            <FilmIcon
              className="size-6"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          )
        )}
        {entry.duration !== undefined && (
          <span className="absolute right-1 bottom-1 rounded-[6px] bg-black/60 px-1 font-mono text-[11px] text-white">
            {formatDuration(entry.duration)}
          </span>
        )}
      </PreviewDialog>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="truncate text-sm font-medium" title={entry.name}>
          {entry.outName}
        </p>
        <p className="text-xs text-mist">
          {sourceLabel(entry.from)} → {formatLabel(entry.to)},{" "}
          {dateFormat.format(entry.createdAt)}
        </p>
        <p className="font-mono text-xs text-mist">
          {formatBytes(entry.inBytes)} →{" "}
          <span className="text-ink">{formatBytes(entry.outBytes)}</span>
          {percent > 0 && (
            <span className="ml-2 text-teal-ink">−{percent}%</span>
          )}
        </p>
        <div className="mt-auto flex gap-1 pt-1">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => download(entry.blob, entry.outName)}
          >
            <DownloadIcon aria-hidden="true" />
            Download
          </Button>
          <Hint label="Delete">
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => history.remove(entry.id)}
              aria-label={`Delete ${entry.outName}`}
            >
              <Trash2Icon aria-hidden="true" />
            </Button>
          </Hint>
        </div>
      </div>
    </li>
  )
}

/** The saved result, full size. Videos play; history keeps only the result, not the original. */
function PreviewDialog({
  entry,
  triggerClassName,
  children,
}: {
  entry: HistoryEntry
  triggerClassName: string
  children: React.ReactNode
}) {
  const [open, setOpen] = React.useState(false)
  useBackClose(open, () => setOpen(false))
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        aria-label={`Preview ${entry.outName}`}
        className={triggerClassName}
      >
        {children}
      </DialogTrigger>
      <DialogBackdrop className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px] transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0" />
      <DialogContent className="fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-32px)] w-[min(1100px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-[20px] border border-line bg-surface shadow-[0_24px_80px_rgb(0_0_0/0.25)] transition-[opacity,scale] duration-200 ease-(--ease-out) data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0">
        <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-3">
          <div className="min-w-0">
            <DialogTitle className="truncate font-medium">
              {entry.outName}
            </DialogTitle>
            <DialogDescription className="font-mono text-sm text-mist">
              {formatLabel(entry.to)}, {formatBytes(entry.outBytes)}
              {entry.width ? `, ${entry.width}×${entry.height}` : ""}
            </DialogDescription>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button
              size="sm"
              onClick={() => download(entry.blob, entry.outName)}
            >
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
        {open && <PreviewMedia entry={entry} />}
      </DialogContent>
    </Dialog>
  )
}

function PreviewMedia({ entry }: { entry: HistoryEntry }) {
  const [url, setUrl] = React.useState<string>()
  const [failed, setFailed] = React.useState(false)
  React.useEffect(() => {
    const next = URL.createObjectURL(entry.blob)
    setUrl(next)
    return () => URL.revokeObjectURL(next)
  }, [entry.blob])

  return (
    <div
      className={cn(
        "relative grid h-[min(70dvh,720px)] place-items-center",
        entry.mode === "video" ? "bg-black" : "bg-subtle"
      )}
    >
      {url &&
        (entry.mode === "video" ? (
          <video
            src={url}
            controls
            autoPlay
            playsInline
            className="size-full object-contain"
            onError={() => setFailed(true)}
          />
        ) : (
          <img
            src={url}
            alt={entry.outName}
            className="size-full object-contain p-4"
            onError={() => setFailed(true)}
          />
        ))}
      {failed && (
        <p className="absolute inset-x-4 bottom-4 rounded-[10px] bg-black/70 px-3 py-2 text-center text-sm text-white">
          This browser can't show this format, but the file is fine. Download it
          to open it elsewhere.
        </p>
      )}
    </div>
  )
}

function ConfirmDelete({
  trigger,
  title,
  confirm,
  onConfirm,
  children,
}: {
  trigger: React.ReactNode
  title: string
  confirm: string
  onConfirm: () => unknown
  children: React.ReactNode
}) {
  const [open, setOpen] = React.useState(false)
  useBackClose(open, () => setOpen(false))
  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger
        className={buttonVariants({ variant: "ghost", size: "sm" })}
      >
        {trigger}
      </AlertDialogTrigger>
      <AlertDialogBackdrop className="fixed inset-0 z-40 bg-black/40 transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0" />
      <AlertDialogContent className="fixed top-1/2 left-1/2 z-50 flex w-[min(420px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 flex-col gap-2 rounded-[20px] border border-line bg-surface p-6 shadow-[0_24px_80px_rgb(0_0_0/0.25)] transition-[opacity,scale] duration-200 ease-(--ease-out) data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0">
        <AlertDialogTitle className="text-lg font-semibold tracking-[-0.02em]">
          {title}
        </AlertDialogTitle>
        <AlertDialogDescription className="text-sm text-mist">
          {children}
        </AlertDialogDescription>
        <div className="mt-4 flex justify-end gap-2">
          <AlertDialogClose
            className={buttonVariants({ variant: "secondary", size: "sm" })}
          >
            Cancel
          </AlertDialogClose>
          <AlertDialogClose
            value="confirm"
            action={onConfirm}
            className={buttonVariants({
              variant: "primary",
              size: "sm",
              className: "bg-danger text-white hover:bg-danger/90",
            })}
          >
            {confirm}
          </AlertDialogClose>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  )
}

/** A native checkbox, so keyboard, forms and screen readers just work; drawn to match. */
function SelectBox({
  checked,
  mixed = false,
  onChange,
  label,
}: {
  checked: boolean
  mixed?: boolean
  onChange: () => void
  label: string
}) {
  const ref = React.useRef<HTMLInputElement>(null)
  React.useEffect(() => {
    if (ref.current) ref.current.indeterminate = mixed
  }, [mixed])

  return (
    <span className="relative grid size-5 place-items-center">
      <input
        ref={ref}
        type="checkbox"
        checked={checked}
        onChange={onChange}
        aria-label={label}
        className="peer size-5 cursor-pointer appearance-none rounded-[6px] border border-line bg-surface shadow-sm transition-colors checked:border-teal checked:bg-teal indeterminate:border-teal indeterminate:bg-teal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal"
      />
      <CheckIcon
        aria-hidden="true"
        strokeWidth={3}
        className="pointer-events-none absolute size-3.5 text-white opacity-0 transition-opacity peer-checked:opacity-100"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute h-0.5 w-2.5 rounded-full bg-white opacity-0 peer-indeterminate:opacity-100"
      />
    </span>
  )
}
