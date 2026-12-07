import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ui-sdk/react/dialog"
import { DownloadIcon, XIcon } from "lucide-react"
import { Hint } from "@/components/ui/hint"
import { Button } from "@/components/ui/button"
import { Compare } from "@/components/compare"
import { download, type Job } from "@/lib/engine"
import { useBackClose } from "@/lib/use-back-close"
import { FORMATS, formatBytes, savedPercent, sourceLabel } from "@/lib/formats"

export function CompareDialog({
  job,
  onClose,
}: {
  job: Job | null
  onClose: () => void
}) {
  const percent = job?.out ? savedPercent(job.file.size, job.out.size) : 0
  useBackClose(!!job, onClose)

  return (
    <Dialog open={!!job} onOpenChange={(open) => !open && onClose()}>
      <DialogBackdrop className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px] transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0" />
      <DialogContent className="fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-32px)] w-[min(1100px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-[20px] border border-line bg-surface shadow-[0_24px_80px_rgb(0_0_0/0.25)] transition-[opacity,scale] duration-200 ease-(--ease-out) data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0">
        {job?.out && job.outUrl && (
          <>
            <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-3">
              <div className="min-w-0">
                <DialogTitle className="truncate font-medium">
                  {job.outName}
                </DialogTitle>
                <DialogDescription className="text-sm text-mist">
                  Drag the divider, or focus it and use the arrow keys, to
                  compare.
                </DialogDescription>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Button
                  size="sm"
                  onClick={() => download(job.out!, job.outName)}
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
            <Compare
              before={job.previewUrl}
              after={job.outUrl}
              beforeLabel={`${sourceLabel(job.from)} ${formatBytes(job.file.size)}`}
              afterLabel={`${FORMATS[job.to].label} ${formatBytes(job.out.size)}${percent > 0 ? ` −${percent}%` : ""}`}
              className="h-[min(70dvh,720px)] bg-subtle"
            />
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
