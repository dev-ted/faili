import * as React from "react"

/**
 * Marks [data-reveal] elements with data-shown the first time they scroll
 * into view; the CSS in styles.css does the rest. Each one reveals once.
 */
export function useReveal() {
  React.useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          entry.target.setAttribute("data-shown", "")
          observer.unobserve(entry.target)
        }
      },
      { rootMargin: "0px 0px -8% 0px" }
    )
    document
      .querySelectorAll("[data-reveal]:not([data-shown])")
      .forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [])
}

/** Stagger index for a revealed item: style={stagger(i)}. */
export const stagger = (i: number) => ({ "--i": i }) as React.CSSProperties
