import * as React from "react"
import { OVERVIEW, seo } from "@/lib/seo"
import { Link, createFileRoute } from "@tanstack/react-router"
import { CountUp } from "@/components/count-up"
import {
  EChart,
  axisStyle,
  tooltip,
  useTokens,
  type ChartOption,
  type Tokens,
} from "@/components/chart"
import {
  FileInput,
  FileInputDropzone,
  FileInputTrigger,
} from "@ui-sdk/react/file-input"
import { StateCard } from "@/components/states"
import { Button, buttonVariants } from "@/components/ui/button"
import { process, useJobs } from "@/lib/engine"
import {
  formatLabel,
  MAX_FILES,
  acceptFor,
  formatBytes,
  savedPercent,
} from "@/lib/formats"
import { history, type HistoryEntry } from "@/lib/history"
import { summarize } from "@/lib/stats"
import { useHistory } from "@/lib/use-history"

export const Route = createFileRoute("/app/overview")({
  head: () => seo(OVERVIEW),
  component: OverviewPage,
})

const shortDate = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
})

function OverviewPage() {
  const { entries, enabled, blocked } = useHistory()
  const tokens = useTokens()
  const stats = React.useMemo(() => summarize(entries ?? []), [entries])
  // Options are rebuilt only when the data or theme changes, not on every render.
  const charts = React.useMemo(
    () =>
      tokens && entries
        ? {
            daily: dailyOption(tokens, stats.daily),
            formats: formatOption(tokens, stats.byFormat),
            scatter: scatterOption(tokens, entries),
          }
        : null,
    [tokens, stats, entries]
  )

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-1">
        <h1 className="text-[40px] leading-none font-semibold tracking-[-0.04em]">
          Overview
        </h1>
        <p className="max-w-[60ch] text-mist">
          Read from this browser's own storage. Nothing here exists anywhere
          else.
        </p>
      </header>

      {entries === null ? (
        <GhostDashboard />
      ) : entries.length === 0 ? (
        <Empty enabled={enabled} blocked={blocked} />
      ) : (
        <>
          <dl className="grid grid-cols-2 divide-line overflow-hidden rounded-[14px] border border-line bg-surface lg:grid-cols-4 lg:divide-x [&>div]:border-line max-lg:[&>div:nth-child(-n+2)]:border-b max-lg:[&>div:nth-child(odd)]:border-r">
            <Kpi label="Saved">
              <CountUp value={stats.saved} format={formatBytes} />
            </Kpi>
            <Kpi label="Files">
              <CountUp value={stats.files} format={String} />
            </Kpi>
            <Kpi label="Smaller overall">
              <CountUp value={stats.reduction} format={(n) => `${n}%`} />
            </Kpi>
            <Kpi label="Most used output">
              {stats.topFormat ? formatLabel(stats.topFormat.format) : "–"}
            </Kpi>
          </dl>

          <div className="grid gap-4 lg:grid-cols-2">
            <Panel
              title="Saved per day"
              note="Last 30 days"
              className="lg:col-span-2"
            >
              {charts && (
                <EChart
                  label={`Bytes saved per day over the last 30 days, ${formatBytes(stats.saved)} in total`}
                  option={charts.daily}
                  className="h-56"
                />
              )}
            </Panel>
            <Panel title="Before and after, by output" note="Total size">
              {charts && (
                <EChart
                  label="Total size before and after, grouped by output format"
                  option={charts.formats}
                  className="h-64"
                />
              )}
            </Panel>
            <Panel title="How much each file shrank" note="By original size">
              {charts && (
                <EChart
                  label="Each file's size reduction plotted against its original size"
                  option={charts.scatter}
                  className="h-64"
                />
              )}
            </Panel>
          </div>

          <Panel
            title="Recent files"
            note={
              <Link
                to="/app/history"
                className="text-teal-ink underline-offset-4 hover:underline"
              >
                See all history
              </Link>
            }
          >
            <ul className="divide-y divide-line">
              {entries.slice(0, 5).map((e) => (
                <li
                  key={e.id}
                  className="grid grid-cols-[minmax(0,1fr)_auto] gap-4 py-3 text-sm sm:grid-cols-[minmax(0,1fr)_96px_96px_64px]"
                >
                  <span className="truncate">{e.outName}</span>
                  <span className="text-right font-mono text-mist max-sm:hidden">
                    {formatBytes(e.inBytes)}
                  </span>
                  <span className="text-right font-mono max-sm:hidden">
                    {formatBytes(e.outBytes)}
                  </span>
                  <span className="text-right font-mono text-teal-ink">
                    {savedPercent(e.inBytes, e.outBytes) > 0
                      ? `−${savedPercent(e.inBytes, e.outBytes)}%`
                      : "kept"}
                  </span>
                </li>
              ))}
            </ul>
          </Panel>
        </>
      )}
    </div>
  )
}

function Kpi({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-2 p-5">
      <dt className="text-sm text-mist">{label}</dt>
      <dd className="font-mono text-3xl font-medium tracking-[-0.04em] tabular-nums sm:text-4xl">
        {children}
      </dd>
    </div>
  )
}

function Panel({
  title,
  note,
  className = "",
  children,
}: {
  title: string
  note: React.ReactNode
  className?: string
  children: React.ReactNode
}) {
  return (
    <section
      className={`flex min-w-0 flex-col gap-3 rounded-[14px] border border-line bg-surface p-5 ${className}`}
    >
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="font-medium">{title}</h2>
        <span className="text-sm text-mist">{note}</span>
      </div>
      {children}
    </section>
  )
}

const BARS = [18, 30, 22, 46, 38, 60, 52, 34, 70, 44, 82, 58, 64, 40, 90, 72]

/** What the dashboard will look like, faded behind the empty-state card. */
function GhostDashboard() {
  const bone = "rounded-full bg-subtle"
  return (
    <div
      aria-hidden="true"
      className="flex flex-col gap-4 [mask-image:linear-gradient(to_bottom,black_30%,transparent_95%)] opacity-70 select-none"
    >
      <div className="grid grid-cols-2 overflow-hidden rounded-[14px] border border-line bg-surface lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="flex flex-col gap-3 border-line p-5 lg:border-r lg:last:border-r-0"
          >
            <span className={`h-3 w-16 ${bone}`} />
            <span className={`h-7 w-24 ${bone}`} />
          </div>
        ))}
      </div>
      <div className="flex h-64 items-end gap-2 rounded-[14px] border border-line bg-surface p-5 sm:gap-3">
        {BARS.map((h, i) => (
          <span
            key={i}
            className="flex-1 rounded-t-[4px] bg-teal/15"
            style={{ height: `${h}%` }}
          />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="h-48 rounded-[14px] border border-line bg-surface" />
        <div className="h-48 rounded-[14px] border border-line bg-surface" />
      </div>
    </div>
  )
}

const FIRST_RUN = { format: "avif", quality: 50, maxEdge: null } as const

function Empty({ enabled, blocked }: { enabled: boolean; blocked: boolean }) {
  const working = useJobs("convert").filter(
    (j) => j.status === "queued" || j.status === "working"
  ).length

  const card = blocked ? (
    <StateCard
      tone="error"
      title="This browser is blocking storage"
      actions={
        <Link to="/app" className={buttonVariants({ size: "sm" })}>
          Convert anyway
        </Link>
      }
    >
      faili can still convert and optimize here, but it can't keep results for
      this dashboard. Private windows and some privacy settings do this.
    </StateCard>
  ) : !enabled ? (
    <StateCard
      tone="off"
      title="History is switched off"
      actions={
        <Button size="sm" onClick={() => (history.enabled = true)}>
          Turn history on
        </Button>
      }
    >
      This dashboard is built from results kept in this browser. Turn history
      back on and new files will show up here. Nothing is ever uploaded.
    </StateCard>
  ) : (
    <FileInput
      multiple
      maxFiles={MAX_FILES}
      value={[]}
      accept={acceptFor("convert")}
      onValueChange={(files) =>
        files.forEach((file) => void process(file, "convert", FIRST_RUN))
      }
    >
      <FileInputDropzone
        target="document"
        pasteTarget="document"
        className="group w-full"
      >
        <StateCard
          title={
            working
              ? `Converting ${working} ${working === 1 ? "file" : "files"}…`
              : "Your dashboard starts with one file"
          }
          className="transition-[border-color,box-shadow] duration-200 group-data-drag-accept:border-teal group-data-drag-accept:shadow-[0_0_0_4px_color-mix(in_oklab,var(--teal)_20%,transparent)]"
          actions={
            <>
              <FileInputTrigger className={buttonVariants({ size: "sm" })}>
                Choose images
              </FileInputTrigger>
              <Link
                to="/app/optimize"
                className={buttonVariants({ variant: "secondary", size: "sm" })}
              >
                Optimize instead
              </Link>
            </>
          }
        >
          Drop up to {MAX_FILES} images anywhere on this page. They're converted
          to AVIF right here and the charts fill in as they land.
        </StateCard>
      </FileInputDropzone>
    </FileInput>
  )

  return (
    <div className="relative">
      <GhostDashboard />
      <div className="absolute inset-x-0 top-10 flex justify-center px-2 sm:top-16">
        <div className="w-full max-w-md">{card}</div>
      </div>
    </div>
  )
}

// ── Chart options ──────────────────────────────────────────────────────
// One teal series per chart; "before" is neutral context, never a second hue.

const grid = { left: 8, right: 16, top: 16, bottom: 8 }

function dailyOption(
  t: Tokens,
  daily: { time: number; saved: number }[]
): ChartOption {
  const axis = axisStyle(t)
  return {
    grid,
    tooltip: {
      ...tooltip(t),
      trigger: "axis",
      axisPointer: {
        type: "shadow",
        shadowStyle: { color: t.subtle, opacity: 0.6 },
      },
      valueFormatter: (v) => formatBytes(Number(v)),
    },
    xAxis: {
      type: "category",
      data: daily.map((d) => shortDate.format(d.time)),
      ...axis,
      splitLine: { show: false },
      axisLabel: { ...axis.axisLabel, interval: 6 },
    },
    yAxis: {
      type: "value",
      ...axis,
      axisLine: { show: false },
      axisLabel: {
        ...axis.axisLabel,
        formatter: (v: number) => formatBytes(v),
      },
    },
    series: [
      {
        name: "Saved",
        type: "bar",
        data: daily.map((d) => d.saved),
        barMaxWidth: 12,
        itemStyle: { color: t.tealInk, borderRadius: [4, 4, 0, 0] },
      },
    ],
  }
}

function formatOption(
  t: Tokens,
  groups: ReturnType<typeof summarize>["byFormat"]
): ChartOption {
  const axis = axisStyle(t)
  const rows = [...groups].reverse()
  const bar = { barWidth: 16, barGap: "-100%" }
  return {
    grid: { ...grid, top: 36 },
    legend: {
      top: 0,
      right: 0,
      itemWidth: 10,
      itemHeight: 10,
      icon: "roundRect",
      textStyle: { color: t.mist, fontFamily: t.font, fontSize: 12 },
    },
    tooltip: {
      ...tooltip(t),
      trigger: "axis",
      axisPointer: {
        type: "shadow",
        shadowStyle: { color: t.subtle, opacity: 0.6 },
      },
      valueFormatter: (v) => formatBytes(Number(v)),
    },
    xAxis: {
      type: "value",
      ...axis,
      axisLabel: {
        ...axis.axisLabel,
        formatter: (v: number) => formatBytes(v),
      },
    },
    yAxis: {
      type: "category",
      data: rows.map((g) => `${formatLabel(g.format)} (${g.count})`),
      ...axis,
      axisLine: { show: false },
      axisLabel: {
        ...axis.axisLabel,
        fontFamily: t.font,
        fontSize: 12,
        color: t.ink,
      },
    },
    series: [
      {
        name: "Before",
        type: "bar",
        ...bar,
        data: rows.map((g) => g.inBytes),
        itemStyle: { color: t.line, borderRadius: [0, 4, 4, 0] },
        label: {
          show: true,
          position: "right",
          color: t.mist,
          fontFamily: t.mono,
          fontSize: 11,
          formatter: ({ dataIndex }) => {
            const g = rows[dataIndex]
            const p = savedPercent(g.inBytes, g.outBytes)
            return p > 0 ? `−${p}%` : ""
          },
        },
      },
      {
        name: "After",
        type: "bar",
        ...bar,
        data: rows.map((g) => g.outBytes),
        itemStyle: { color: t.tealInk, borderRadius: [0, 4, 4, 0] },
      },
    ],
  }
}

function scatterOption(t: Tokens, entries: HistoryEntry[]): ChartOption {
  const axis = axisStyle(t)
  return {
    grid: { ...grid, top: 24 },
    tooltip: {
      ...tooltip(t),
      trigger: "item",
      formatter: (p) => {
        const e = entries[(p as { dataIndex: number }).dataIndex]
        return `<b>${e.outName.replace(/</g, "&lt;")}</b><br/>${formatBytes(e.inBytes)} → ${formatBytes(e.outBytes)}, ${savedPercent(e.inBytes, e.outBytes)}% smaller`
      },
    },
    xAxis: {
      type: "log",
      ...axis,
      axisLabel: {
        ...axis.axisLabel,
        formatter: (v: number) => formatBytes(v),
      },
    },
    yAxis: {
      type: "value",
      max: 100,
      ...axis,
      axisLine: { show: false },
      axisLabel: { ...axis.axisLabel, formatter: "{value}%" },
    },
    series: [
      {
        name: "Files",
        type: "scatter",
        symbolSize: 10,
        data: entries.map((e) => [
          Math.max(1, e.inBytes),
          savedPercent(e.inBytes, e.outBytes),
        ]),
        itemStyle: {
          color: t.tealInk,
          opacity: 0.85,
          borderColor: t.surface,
          borderWidth: 2,
        },
        emphasis: { scale: 1.4 },
      },
    ],
  }
}
