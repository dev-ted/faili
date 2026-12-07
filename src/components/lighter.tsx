import * as React from "react"

/**
 * The hero word. Instrument Sans has variable weight and width, so "lighter"
 * literally loses weight and narrows once a file has been weighed. The redline
 * under it is as wide as the word, so it shrinks with it.
 */
export function Lighter({ heavy, label }: { heavy: boolean; label: string }) {
  const [held, setHeld] = React.useState(false)
  const isHeavy = heavy || held

  return (
    <span
      className="relative inline-flex cursor-default flex-col items-center"
      onPointerEnter={(e) => e.pointerType === "mouse" && setHeld(true)}
      onPointerLeave={() => setHeld(false)}
    >
      <span
        className="block pb-[0.06em] text-[clamp(88px,21vw,232px)] leading-[0.82] tracking-[-0.055em] text-ink transition-[font-weight,font-stretch] duration-[1600ms] ease-(--ease-in-out)"
        style={{
          fontWeight: isHeavy ? 700 : 400,
          fontStretch: isHeavy ? "100%" : "75%",
        }}
      >
        lighter
      </span>
      <span
        aria-hidden="true"
        className="mt-3 flex w-full items-center gap-2 text-coral"
      >
        <span className="h-3 w-px bg-current" />
        <span className="h-px flex-1 bg-current" />
        <span className="px-1 font-mono text-xs font-normal tracking-normal whitespace-nowrap tabular-nums sm:text-sm">
          {label}
        </span>
        <span className="h-px flex-1 bg-current" />
        <span className="h-3 w-px bg-current" />
      </span>
    </span>
  )
}
