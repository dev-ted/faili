import * as React from "react"
import {
  Slider,
  SliderControl,
  SliderThumb,
  SliderTrack,
} from "@ui-sdk/react/slider"
import { cn } from "cn"

interface CompareProps {
  before: string
  after: string
  beforeLabel: React.ReactNode
  afterLabel: React.ReactNode
  /** Sweep once across the image when it first appears: the home page signature. */
  sweep?: boolean
  className?: string
}

/** Original on the left, result on the right, a draggable divider between. */
export function Compare({
  before,
  after,
  beforeLabel,
  afterLabel,
  sweep,
  className,
}: CompareProps) {
  const [value, setValue] = React.useState(sweep ? 92 : 50)
  const [touched, setTouched] = React.useState(false)

  React.useEffect(() => {
    if (
      !sweep ||
      touched ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      if (sweep) setValue(50)
      return
    }
    let frame = 0
    const start = performance.now()
    const duration = 1600
    // ease-in-out from 92 → 50, same curve as --ease-in-out
    const ease = (t: number) =>
      t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      setValue(92 - 42 * ease(t))
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [sweep, touched, after])

  return (
    <div
      className={cn("relative isolate overflow-hidden select-none", className)}
    >
      <img
        src={after}
        alt=""
        draggable={false}
        className="block size-full object-contain"
      />
      <img
        src={before}
        alt=""
        draggable={false}
        className="absolute inset-0 size-full object-contain"
        style={{ clipPath: `inset(0 ${100 - value}% 0 0)` }}
      />

      <span className="pointer-events-none absolute top-3 left-3 rounded-full bg-ink/80 px-2.5 py-1 font-mono text-xs text-paper backdrop-blur">
        {beforeLabel}
      </span>
      <span className="pointer-events-none absolute top-3 right-3 rounded-full bg-teal px-2.5 py-1 font-mono text-xs text-[#0a0a0a]">
        {afterLabel}
      </span>

      <Slider
        value={value}
        onValueChange={(next) => {
          setTouched(true)
          setValue(next)
        }}
        step={0.5}
        className="absolute inset-0"
      >
        <SliderControl className="absolute inset-0 cursor-ew-resize">
          <SliderTrack className="h-full w-full">
            <SliderThumb
              aria-label="Divider between original and result"
              className="group flex h-full w-0 items-center justify-center"
            >
              <span className="absolute inset-y-0 w-px bg-paper shadow-[0_0_0_1px_rgb(0_0_0/0.15)]" />
              <span className="relative grid size-8 place-items-center rounded-full border border-line bg-paper shadow-card transition-transform duration-150 ease-(--ease-out) group-has-focus-visible:outline-2 group-has-focus-visible:outline-teal group-data-dragging:scale-95">
                <svg
                  viewBox="0 0 16 16"
                  className="size-4 text-ink"
                  aria-hidden="true"
                >
                  <path
                    d="M6 4 2 8l4 4M10 4l4 4-4 4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
            </SliderThumb>
          </SliderTrack>
        </SliderControl>
      </Slider>
    </div>
  )
}
