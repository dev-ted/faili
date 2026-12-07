import * as React from "react"
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control"
import { Hint } from "@/components/ui/hint"
import { MonitorIcon, MoonIcon, SunIcon } from "lucide-react"

export type Theme = "system" | "light" | "dark"
export const THEMES = [
  { value: "light", label: "Light", Icon: SunIcon },
  { value: "dark", label: "Dark", Icon: MoonIcon },
  { value: "system", label: "System", Icon: MonitorIcon },
] as const

/** The saved theme and a setter that applies and remembers it. */
export function useTheme() {
  const [theme, setTheme] = React.useState<Theme>("system")

  React.useEffect(() => {
    setTheme(
      (document.documentElement.dataset.colorScheme as Theme | undefined) ??
        "system"
    )
  }, [])

  const apply = (next: Theme) => {
    setTheme(next)
    if (next === "system") delete document.documentElement.dataset.colorScheme
    else document.documentElement.dataset.colorScheme = next
    try {
      localStorage.setItem("faili:theme", next)
    } catch {
      // Storage blocked: the choice lasts for this visit.
    }
  }

  return [theme, apply] as const
}

export function ThemeToggle() {
  const [theme, apply] = useTheme()

  return (
    <SegmentedControl
      aria-label="Theme"
      value={theme}
      onValueChange={(next) => next && apply(next)}
      className="relative isolate inline-flex rounded-full bg-subtle p-0.5"
    >
      <SegmentedControlIndicator className="absolute top-(--segmented-control-indicator-top) left-(--segmented-control-indicator-left) -z-10 h-(--segmented-control-indicator-height) w-(--segmented-control-indicator-width) rounded-full bg-surface shadow-card transition-[left] duration-200 ease-(--ease-out) not-data-visible:hidden data-[activation-direction=none]:transition-none dark:bg-[#404040]" />
      {THEMES.map(({ value, label, Icon }) => (
        <Hint key={value} label={label}>
          <SegmentedControlItem
            value={value}
            aria-label={label}
            className="grid size-7 place-items-center rounded-full text-mist transition-colors data-checked:text-ink"
          >
            <Icon className="size-3.5" aria-hidden="true" />
          </SegmentedControlItem>
        </Hint>
      ))}
    </SegmentedControl>
  )
}
