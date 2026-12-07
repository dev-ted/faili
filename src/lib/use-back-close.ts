import * as React from "react"
import { useRouter } from "@tanstack/react-router"

/**
 * While an overlay is open, the back button (Android's, a swipe, the browser's)
 * closes it instead of leaving the page. Opening adds a history entry for the
 * same URL; closing any other way takes that entry back off.
 */
export function useBackClose(open: boolean, close: () => void) {
  const { history } = useRouter()
  const closeRef = React.useRef(close)
  React.useEffect(() => {
    closeRef.current = close
  })

  React.useEffect(() => {
    if (!open) return
    const key = crypto.randomUUID()
    const { href, state } = history.location
    history.push(href, { ...state, overlay: key })

    let popped = false
    const unsubscribe = history.subscribe(() => {
      if (popped || history.location.state.overlay === key) return
      popped = true
      closeRef.current()
    })
    return () => {
      unsubscribe()
      if (!popped) history.back()
    }
  }, [open, history])
}

declare module "@tanstack/history" {
  interface HistoryState {
    overlay?: string
  }
}
