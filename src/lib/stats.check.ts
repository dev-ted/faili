// Run with: node src/lib/stats.check.ts
import assert from "node:assert/strict"
import { summarize } from "./stats.ts"

const now = new Date(2026, 11, 5, 12).getTime()
const day = 86_400_000
const s = summarize(
  [
    {
      createdAt: now,
      mode: "convert",
      name: "a",
      to: "avif",
      inBytes: 1000,
      outBytes: 200,
    },
    {
      createdAt: now - day,
      mode: "convert",
      name: "b",
      to: "avif",
      inBytes: 1000,
      outBytes: 400,
    },
    {
      createdAt: now - day,
      mode: "optimize",
      name: "c",
      to: "png",
      inBytes: 500,
      outBytes: 600,
    },
    {
      createdAt: now - 40 * day,
      mode: "optimize",
      name: "d",
      to: "jpeg",
      inBytes: 3000,
      outBytes: 1000,
    },
  ],
  now
)

assert.equal(s.files, 4)
assert.equal(s.saved, 5500 - 2200)
assert.equal(s.reduction, 60)
assert.equal(s.topFormat?.format, "avif")
assert.equal(s.daily.length, 30)
assert.equal(s.daily[29].saved, 800)
// A file that grew counts as zero saved, not negative.
assert.equal(s.daily[28].saved, 600)
assert.deepEqual(
  s.byFormat.map((g) => g.format),
  ["jpeg", "avif", "png"]
)
assert.deepEqual(summarize([], now).topFormat, null)

console.log("stats: ok")
