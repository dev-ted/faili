import * as React from "react"
import { Link } from "@tanstack/react-router"
import { CountUp, useInView } from "@/components/count-up"
import { Logo } from "@/components/logo"
import { buttonVariants } from "@/components/ui/button"
import type { Weighed } from "@/components/scale"
import { formatBytes } from "@/lib/formats"
import { history } from "@/lib/history"

const LINKS = [
  { to: "/app", label: "Convert" },
  { to: "/app/optimize", label: "Optimize" },
  { to: "/app/video", label: "Compress video" },
  { to: "/app/history", label: "History" },
] as const

function useSavedOnDevice() {
  const [saved, setSaved] = React.useState({ bytes: 0, files: 0 })
  React.useEffect(() => {
    const load = () =>
      history.list().then(
        (entries) =>
          setSaved({
            bytes: entries.reduce(
              (sum, e) => sum + Math.max(0, e.inBytes - e.outBytes),
              0
            ),
            files: entries.length,
          }),
        () => undefined
      )
    void load()
    return history.subscribe(() => void load())
  }, [])
  return saved
}

export function SiteFooter({ weighed }: { weighed: Weighed | null }) {
  const [ref, inView] = useInView<HTMLElement>()
  const fromHistory = useSavedOnDevice()
  const bytes =
    fromHistory.bytes +
    (weighed ? Math.max(0, weighed.inBytes - weighed.outBytes) : 0)
  const files = fromHistory.files + (weighed ? 1 : 0)

  return (
    <footer
      ref={ref}
      className="border-t border-line bg-subtle/70 dark:bg-surface/50"
    >
      <div className="mx-auto grid w-full max-w-5xl gap-12 px-4 py-20 sm:px-6 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div className="flex flex-col items-start gap-5">
          <p className="text-sm text-mist">Weight lifted on this device</p>
          <p
            aria-live="polite"
            className="font-mono text-6xl font-medium tracking-[-0.05em] text-ink tabular-nums sm:text-8xl"
          >
            <CountUp
              value={bytes}
              format={formatBytes}
              run={inView}
              duration={1400}
            />
          </p>
          <p className="max-w-[44ch] text-mist">
            Across {files} {files === 1 ? "file" : "files"}
            {weighed && !weighed.own ? ", counting the sample above" : ""}. None
            of it was uploaded, and none of it is stored anywhere else.
          </p>
          <Link to="/app" className={buttonVariants({ size: "lg" })}>
            Add to it
          </Link>
        </div>

        <nav
          aria-label="Footer"
          className="grid grid-cols-2 content-start gap-8 text-sm md:justify-self-end"
        >
          <div className="flex flex-col gap-3">
            <p className="text-mist">Tools</p>
            {LINKS.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className="w-fit underline-offset-4 hover:underline"
              >
                {link.label}
              </Link>
            ))}
          </div>
          <div className="flex flex-col gap-3">
            <p className="text-mist">This page</p>
            <a
              href="#inside"
              className="w-fit underline-offset-4 hover:underline"
            >
              How it works
            </a>
            <a
              href="#questions"
              className="w-fit underline-offset-4 hover:underline"
            >
              Questions
            </a>
          </div>
        </nav>
      </div>

      <div className="border-t border-line">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-6 text-sm text-mist sm:px-6">
          <div className="flex items-center gap-4">
            <Logo />
            <span>
              © {new Date().getFullYear()} faili. All rights reserved.
            </span>
          </div>
          <p>Your files never leave your device.</p>
        </div>
      </div>
    </footer>
  )
}
