// Run with: node src/lib/formats.check.ts
import assert from "node:assert/strict"
import {
  dedupeNames,
  fitShortSide,
  sizePlan,
  stepDown,
  videoFormatOf,
  fitWithin,
  formatBytes,
  mimeOf,
  outputName,
  savedPercent,
  targetFormat,
} from "./formats.ts"

const optimize = { format: "original", quality: 75, maxEdge: null } as const
const toAvif = { format: "avif", quality: 50, maxEdge: null } as const

assert.equal(targetFormat("image/jpeg", optimize), "jpeg")
assert.equal(targetFormat("image/svg+xml", optimize), "svg")
assert.equal(targetFormat("image/gif", optimize), null)
assert.equal(targetFormat("image/gif", toAvif), "avif")
assert.equal(targetFormat("application/pdf", toAvif), null)

assert.equal(mimeOf({ name: "a.JPG", type: "" }), "image/jpeg")
assert.equal(mimeOf({ name: "a.png", type: "image/png" }), "image/png")

assert.equal(outputName("holiday.photo.jpeg", "avif"), "holiday.photo.avif")
assert.equal(outputName(".png", "webp"), "file.webp")
assert.equal(outputName("clip.MOV", "mp4"), "clip.mp4")
assert.equal(mimeOf({ name: "clip.mov", type: "" }), "video/quicktime")
assert.deepEqual(fitShortSide(1920, 1080, 720), { width: 1280, height: 720 })
assert.deepEqual(fitShortSide(1080, 1920, 720), { width: 720, height: 1280 })
assert.deepEqual(fitShortSide(1280, 720, 1080), { width: 1280, height: 720 })
assert.deepEqual(fitShortSide(1001, 563, null), { width: 1002, height: 564 })

assert.equal(videoFormatOf("video/quicktime"), "mov")
assert.equal(videoFormatOf("video/unknown"), "mp4")
const hd = { width: 1920, height: 1080, shortSide: null, audio: true }
// 60 s into 25 MB: ~3.1 Mbps of video, enough for 1080p.
const p1 = sizePlan(25e6, 60, hd)!
assert.ok(p1.bitrate > 3_000_000 && p1.bitrate < 3_300_000)
assert.equal(p1.shortSide, 1080)
// 5 minutes into 10 MB: ~160 kbps, drops to a small resolution.
assert.ok(sizePlan(10e6, 300, hd)!.shortSide <= 360)
// The resolution setting is a ceiling, and the source size is too.
assert.equal(sizePlan(500e6, 60, { ...hd, shortSide: 720 })!.shortSide, 720)
assert.equal(sizePlan(500e6, 60, hd)!.shortSide, 1080)
// Portrait works on the short side.
assert.equal(
  sizePlan(25e6, 60, { ...hd, width: 1080, height: 1920 })!.shortSide,
  1080
)
assert.equal(stepDown(720), 480)
assert.equal(stepDown(1000), 720)
assert.equal(stepDown(240), null)
// An hour into 1 MB can't be done.
assert.equal(sizePlan(1e6, 3600, hd), null)
assert.deepEqual(dedupeNames(["a.avif", "a.avif", "b.avif", "a.avif"]), [
  "a.avif",
  "a (2).avif",
  "b.avif",
  "a (3).avif",
])

assert.equal(formatBytes(999), "999 B")
assert.equal(formatBytes(1_500), "1.5 KB")
assert.equal(formatBytes(2_400_000), "2.4 MB")
assert.equal(savedPercent(1000, 250), 75)
assert.equal(savedPercent(1000, 1200), -20)
assert.equal(savedPercent(1_600_000, 4_600), 99)

assert.deepEqual(fitWithin(4000, 3000, 2048), { width: 2048, height: 1536 })
assert.deepEqual(fitWithin(800, 600, 2048), { width: 800, height: 600 })
assert.deepEqual(fitWithin(800, 600, null), { width: 800, height: 600 })

console.log("formats: ok")
