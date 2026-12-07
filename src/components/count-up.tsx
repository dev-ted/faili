import * as React from "react"

/** True once the element has scrolled into view; stays true. */
export function useInView<T extends Element>(margin = "0px 0px -15% 0px") {
  const ref = React.useRef<T>(null)
  const [inView, setInView] = React.useState(false)

  React.useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true)
          observer.disconnect()
        }
      },
      { rootMargin: margin }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [margin])

  return [ref, inView] as const
}

const easeOut = (t: number) => 1 - Math.pow(1 - t, 4)

/** Counts from the last shown value to `value` once `run` is true. */
export function CountUp({
  value,
  format,
  start = 0,
  run = true,
  duration = 900,
}: {
  value: number
  /** Where the count begins on first run. */
  start?: number
  format: (n: number) => string
  run?: boolean
  duration?: number
}) {
  const [shown, setShown] = React.useState(start)
  const from = React.useRef(start)

  React.useEffect(() => {
    if (!run) return
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      from.current = value
      setShown(value)
      return
    }
    const t0 = performance.now()
    const begin = from.current
    let frame = 0
    const tick = (now: number) => {
      const t = Math.min(1, (now - t0) / duration)
      const next = begin + (value - begin) * easeOut(t)
      from.current = next
      setShown(next)
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [value, run, duration])

  return <>{format(Math.round(shown))}</>
}
