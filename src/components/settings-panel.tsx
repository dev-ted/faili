import { Field, FieldDescription, FieldLabel } from "@ui-sdk/react/field"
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
import {
  Slider,
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
  SliderValue,
} from "@ui-sdk/react/slider"
import { CheckIcon, ChevronDownIcon } from "lucide-react"
import {
  FORMATS,
  type Mode,
  type OutputFormat,
  type Settings,
} from "@/lib/formats"

const OUTPUTS: OutputFormat[] = ["avif", "webp", "jpeg", "png"]
const SIZES = [
  { value: "original", label: "Keep original size" },
  { value: "3840", label: "3840 px (4K)" },
  { value: "2560", label: "2560 px" },
  { value: "1920", label: "1920 px (Full HD)" },
  { value: "1280", label: "1280 px" },
  { value: "640", label: "640 px" },
]

const HINTS: Record<OutputFormat, string> = {
  avif: "Smallest files. Supported by every current browser.",
  webp: "Small files, fast to encode, supported everywhere.",
  jpeg: "Works in every app and inbox, including older ones.",
  png: "Lossless. Best for screenshots, logos and transparency.",
}

export function SettingsPanel({
  mode,
  settings,
  onChange,
}: {
  mode: Mode
  settings: Settings
  onChange: (next: Settings) => void
}) {
  const set = (patch: Partial<Settings>) => onChange({ ...settings, ...patch })
  const lossless = settings.format === "png"

  return (
    <div className="flex flex-col gap-6">
      {mode === "convert" && settings.format !== "original" ? (
        <Field className="flex flex-col gap-2">
          <FieldLabel className="text-sm font-medium">Convert to</FieldLabel>
          <SegmentedControl
            value={settings.format}
            onValueChange={(format) => format && set({ format: format })}
            className="relative isolate grid grid-cols-4 rounded-full bg-subtle p-1"
          >
            <SegmentedControlIndicator className="absolute top-(--segmented-control-indicator-top) left-(--segmented-control-indicator-left) -z-10 h-(--segmented-control-indicator-height) w-(--segmented-control-indicator-width) rounded-full bg-surface shadow-card transition-[left,width] duration-200 ease-(--ease-out) not-data-visible:hidden data-[activation-direction=none]:transition-none dark:bg-[#404040]" />
            {OUTPUTS.map((format) => (
              <SegmentedControlItem
                key={format}
                value={format}
                className="h-8 rounded-full text-sm font-medium text-mist transition-colors data-checked:text-ink"
              >
                {FORMATS[format].label}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
          <FieldDescription className="text-sm text-mist">
            {HINTS[settings.format]}
          </FieldDescription>
        </Field>
      ) : (
        <div className="flex flex-col gap-1">
          <p className="text-sm font-medium">Format</p>
          <p className="text-sm text-mist">
            Each file keeps its format. If a file can't get any smaller, you get
            the original back untouched.
          </p>
        </div>
      )}

      {!lossless && (
        <Field className="flex flex-col gap-3">
          <Slider
            value={settings.quality}
            onValueChange={(quality) => set({ quality: quality })}
            min={10}
            max={100}
            step={1}
            className="flex flex-col gap-3"
          >
            <div className="flex items-baseline justify-between">
              <FieldLabel className="text-sm font-medium">Quality</FieldLabel>
              <SliderValue className="font-mono text-sm text-mist tabular-nums" />
            </div>
            <SliderControl className="flex h-5 cursor-pointer items-center">
              <SliderTrack className="relative h-1.5 w-full rounded-full bg-subtle">
                <SliderIndicator className="h-full rounded-full bg-teal" />
                <SliderThumb className="size-4 rounded-full border border-line bg-paper shadow-card transition-transform duration-150 ease-(--ease-out) has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-teal data-dragging:scale-110" />
              </SliderTrack>
            </SliderControl>
          </Slider>
          <FieldDescription className="text-sm text-mist">
            Lower means smaller files. Around{" "}
            {settings.format === "avif" ? 50 : 75} looks clean for photos.
            {settings.format === "original" &&
              " PNG and SVG files are always compressed losslessly."}
          </FieldDescription>
        </Field>
      )}

      <Field className="flex flex-col gap-2">
        <FieldLabel className="text-sm font-medium">Longest edge</FieldLabel>
        <Select
          items={SIZES}
          value={settings.maxEdge ? String(settings.maxEdge) : "original"}
          onValueChange={(value) =>
            set({
              maxEdge: value === "original" || !value ? null : Number(value),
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
          Smaller images are never scaled up.
        </FieldDescription>
      </Field>
    </div>
  )
}
