// A synthetic screenshot with grain, so the landing demo behaves like a real photo.
const W = 1200
const H = 760

/** An abstract interface composition, with grain so it behaves like a real photo of a screen. */
export function drawSample(): HTMLCanvasElement {
  const canvas = document.createElement("canvas")
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext("2d")!

  const sky = ctx.createLinearGradient(0, 0, W, H)
  sky.addColorStop(0, "#e6f4f1")
  sky.addColorStop(0.55, "#f5f5f5")
  sky.addColorStop(1, "#d9ece8")
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, W, H)

  ctx.strokeStyle = "rgba(23,23,23,0.06)"
  for (let x = 0; x <= W; x += 24) ctx.strokeRect(x, 0, 0, H)
  for (let y = 0; y <= H; y += 24) ctx.strokeRect(0, y, W, 0)

  const glow = ctx.createRadialGradient(880, 180, 10, 880, 180, 420)
  glow.addColorStop(0, "rgba(20,184,166,0.35)")
  glow.addColorStop(1, "rgba(20,184,166,0)")
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, W, H)

  const panel = (
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    fill: string
  ) => {
    ctx.save()
    ctx.shadowColor = "rgba(0,0,0,0.10)"
    ctx.shadowBlur = 40
    ctx.shadowOffsetY = 12
    ctx.fillStyle = fill
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, r)
    ctx.fill()
    ctx.restore()
  }

  panel(96, 96, 1008, 568, 20, "#ffffff")
  panel(120, 144, 216, 496, 14, "#f5f5f5")
  for (let i = 0; i < 6; i++)
    panel(
      144,
      176 + i * 48,
      i === 1 ? 168 : 120,
      20,
      10,
      i === 1 ? "#171717" : "#e5e5e5"
    )

  const art = ctx.createLinearGradient(360, 144, 1080, 460)
  art.addColorStop(0, "#0f766e")
  art.addColorStop(0.5, "#14b8a6")
  art.addColorStop(1, "#99e6da")
  panel(360, 144, 720, 312, 14, "#ffffff")
  ctx.fillStyle = art
  ctx.beginPath()
  ctx.roundRect(360, 144, 720, 312, 14)
  ctx.fill()
  ctx.fillStyle = "rgba(255,255,255,0.9)"
  ctx.beginPath()
  ctx.arc(540, 300, 86, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = "#171717"
  ctx.beginPath()
  ctx.roundRect(780, 220, 48, 120, 24)
  ctx.fill()
  ctx.fillStyle = "#ccfbf1"
  ctx.beginPath()
  ctx.roundRect(844, 280, 48, 80, 24)
  ctx.fill()

  for (let i = 0; i < 3; i++) {
    panel(360 + i * 248, 480, 224, 160, 14, "#ffffff")
    ctx.fillStyle = "#e5e5e5"
    ctx.fillRect(384 + i * 248, 504, 120, 12)
    ctx.fillStyle = i === 0 ? "#14b8a6" : "#d4d4d4"
    ctx.fillRect(384 + i * 248, 600, 40 + i * 50, 12)
  }

  const pixels = ctx.getImageData(0, 0, W, H)
  let seed = 7
  for (let i = 0; i < pixels.data.length; i += 4) {
    seed = (seed * 16807) % 2147483647
    const n = (seed / 2147483647 - 0.5) * 24
    pixels.data[i] += n
    pixels.data[i + 1] += n
    pixels.data[i + 2] += n
  }
  ctx.putImageData(pixels, 0, 0)
  return canvas
}
