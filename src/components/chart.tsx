import * as React from "react"
import * as echarts from "echarts/core"
import { BarChart, ScatterChart } from "echarts/charts"
import {
  GridComponent,
  LegendComponent,
  TooltipComponent,
} from "echarts/components"
import { SVGRenderer } from "echarts/renderers"
import type { BarSeriesOption, ScatterSeriesOption } from "echarts/charts"
import type {
  GridComponentOption,
  LegendComponentOption,
  TooltipComponentOption,
} from "echarts/components"

// Only what the dashboard draws, so the bundle stays small. SVG: crisp, light, few points.
echarts.use([
  BarChart,
  ScatterChart,
  GridComponent,
  LegendComponent,
  TooltipComponent,
  SVGRenderer,
])

export type ChartOption = echarts.ComposeOption<
  | BarSeriesOption
  | ScatterSeriesOption
  | GridComponentOption
  | LegendComponentOption
  | TooltipComponentOption
>

export interface Tokens {
  ink: string
  mist: string
  line: string
  surface: string
  subtle: string
  teal: string
  tealInk: string
  font: string
  mono: string
}

function readTokens(): Tokens {
  const css = getComputedStyle(document.documentElement)
  const v = (name: string) => css.getPropertyValue(name).trim()
  return {
    ink: v("--ink"),
    mist: v("--mist"),
    line: v("--line"),
    surface: v("--surface"),
    subtle: v("--subtle"),
    teal: v("--teal"),
    tealInk: v("--teal-ink"),
    font: "Instrument Sans Variable, system-ui, sans-serif",
    mono: "JetBrains Mono Variable, ui-monospace, monospace",
  }
}

/** Brand tokens as plain colors, re-read when the theme changes. */
export function useTokens(): Tokens | null {
  const [tokens, setTokens] = React.useState<Tokens | null>(null)

  React.useEffect(() => {
    const update = () => setTokens(readTokens())
    update()
    const media = matchMedia("(prefers-color-scheme: dark)")
    media.addEventListener("change", update)
    const observer = new MutationObserver(update)
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-color-scheme"],
    })
    return () => {
      media.removeEventListener("change", update)
      observer.disconnect()
    }
  }, [])

  return tokens
}

/** Shared tooltip look: a small surface card, text in text tokens. */
export function tooltip(t: Tokens): TooltipComponentOption {
  return {
    backgroundColor: t.surface,
    borderColor: t.line,
    borderWidth: 1,
    padding: [8, 12],
    textStyle: { color: t.ink, fontFamily: t.font, fontSize: 13 },
    extraCssText: "border-radius:10px;box-shadow:0 8px 24px rgb(0 0 0 / 0.08);",
  }
}

export function axisStyle(t: Tokens) {
  return {
    axisLine: { lineStyle: { color: t.line } },
    axisTick: { show: false },
    splitLine: { lineStyle: { color: t.line, width: 1 } },
    axisLabel: { color: t.mist, fontFamily: t.mono, fontSize: 11 },
  }
}

export function EChart({
  option,
  label,
  className,
}: {
  option: ChartOption
  label: string
  className?: string
}) {
  const ref = React.useRef<HTMLDivElement>(null)
  const chart = React.useRef<echarts.ECharts | null>(null)

  React.useEffect(() => {
    const el = ref.current
    if (!el) return
    const instance = echarts.init(el, null, { renderer: "svg" })
    chart.current = instance
    const observer = new ResizeObserver(() => instance.resize())
    observer.observe(el)
    return () => {
      observer.disconnect()
      instance.dispose()
      chart.current = null
    }
  }, [])

  React.useEffect(() => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches
    chart.current?.setOption(
      { animation: !reduce, animationDuration: 600, ...option },
      { notMerge: true }
    )
  }, [option])

  return <div ref={ref} role="img" aria-label={label} className={className} />
}
