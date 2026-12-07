import * as React from "react"
import { history, type HistoryEntry } from "./history"

/** History entries, whether saving is on, storage used, and whether storage is blocked. Updates live. */
export function useHistory() {
  const [entries, setEntries] = React.useState<HistoryEntry[] | null>(null)
  const [enabled, setEnabled] = React.useState(true)
  const [usage, setUsage] = React.useState<number | null>(null)
  // Private windows and some privacy settings refuse IndexedDB outright.
  const [blocked, setBlocked] = React.useState(false)

  React.useEffect(() => {
    const load = () => {
      setEnabled(history.enabled)
      history.list().then(
        (list) => {
          setBlocked(false)
          setEntries(list)
        },
        () => {
          setBlocked(true)
          setEntries([])
        }
      )
      navigator.storage
        .estimate()
        .then((e) => setUsage(e.usage ?? null))
        .catch(() => setUsage(null))
    }
    load()
    return history.subscribe(load)
  }, [])

  return { entries, enabled, usage, blocked }
}
