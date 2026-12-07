import type { Format, VideoFormat } from "./formats"

export interface StatEntry {
  createdAt: number
  mode: "convert" | "optimize" | "video"
  name: string
  to: Format | VideoFormat
  inBytes: number
  outBytes: number
}

const DAY = 86_400_000

const dayKey = (time: number) => {
  const d = new Date(time)
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
}

export function summarize(entries: StatEntry[], now = Date.now(), days = 30) {
  const inBytes = entries.reduce((sum, e) => sum + e.inBytes, 0)
  const outBytes = entries.reduce((sum, e) => sum + e.outBytes, 0)

  const perDay = new Map<string, number>()
  for (const e of entries) {
    const key = dayKey(e.createdAt)
    perDay.set(
      key,
      (perDay.get(key) ?? 0) + Math.max(0, e.inBytes - e.outBytes)
    )
  }
  const daily = Array.from({ length: days }, (_, i) => {
    const time = now - (days - 1 - i) * DAY
    return { time, saved: perDay.get(dayKey(time)) ?? 0 }
  })

  const groups = new Map<
    Format | VideoFormat,
    { count: number; inBytes: number; outBytes: number }
  >()
  for (const e of entries) {
    const g = groups.get(e.to) ?? { count: 0, inBytes: 0, outBytes: 0 }
    g.count++
    g.inBytes += e.inBytes
    g.outBytes += e.outBytes
    groups.set(e.to, g)
  }
  const byFormat = [...groups]
    .map(([format, g]) => ({ format, ...g }))
    .sort((a, b) => b.inBytes - a.inBytes)

  return {
    files: entries.length,
    inBytes,
    outBytes,
    saved: Math.max(0, inBytes - outBytes),
    /** Share of all input bytes removed, 0–100. */
    reduction: inBytes ? Math.round((1 - outBytes / inBytes) * 100) : 0,
    topFormat: byFormat.reduce<(typeof byFormat)[number] | null>(
      (top, g) => (!top || g.count > top.count ? g : top),
      null
    ),
    daily,
    byFormat,
  }
}
