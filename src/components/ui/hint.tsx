import type * as React from "react"
import { Tooltip, TooltipContent, TooltipTrigger } from "@ui-sdk/react/tooltip"

/**
 * Names an icon-only control on hover and keyboard focus. The child is the
 * control itself (a Button, DialogClose…); it keeps its own aria-label.
 */
export function Hint({
  label,
  children,
}: {
  label: string
  children: React.ReactElement
}) {
  return (
    <Tooltip delay={400}>
      <TooltipTrigger render={children} />
      <TooltipContent
        sideOffset={6}
        className="z-50 origin-(--transform-origin) rounded-[8px] bg-ink px-2 py-1 text-xs font-medium whitespace-nowrap text-paper shadow-card transition-[opacity,scale] duration-150 ease-out data-ending-style:scale-95 data-ending-style:opacity-0 data-instant:transition-none data-starting-style:scale-95 data-starting-style:opacity-0"
      >
        {label}
      </TooltipContent>
    </Tooltip>
  )
}
