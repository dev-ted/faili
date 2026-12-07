import * as React from "react"
import { Link, Outlet, createFileRoute } from "@tanstack/react-router"
import {
  ArrowLeftRightIcon,
  ChartColumnIcon,
  FeatherIcon,
  FilmIcon,
  HistoryIcon,
  ShieldCheckIcon,
} from "lucide-react"
import { Logo } from "@/components/logo"
import { ThemeToggle } from "@/components/theme-toggle"

export const Route = createFileRoute("/app")({ component: AppShell })

const NAV = [
  { to: "/app/overview", label: "Overview", Icon: ChartColumnIcon },
  { to: "/app", label: "Convert", Icon: ArrowLeftRightIcon },
  { to: "/app/optimize", label: "Optimize", Icon: FeatherIcon },
  { to: "/app/video", label: "Video", Icon: FilmIcon },
  { to: "/app/history", label: "History", Icon: HistoryIcon },
] as const

function AppShell() {
  // Offline support and install. Only in builds: in dev it would cache stale code.
  React.useEffect(() => {
    if (import.meta.env.PROD && "serviceWorker" in navigator)
      navigator.serviceWorker.register("/sw.js").catch(() => {})
  }, [])

  return (
    <div className="min-h-svh bg-paper">
      <header className="sticky top-0 z-30 border-b border-line bg-paper/85 pt-[env(safe-area-inset-top)] backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-4 sm:px-6">
          <Link to="/" aria-label="faili home" className="shrink-0 rounded-md">
            <Logo />
          </Link>

          <nav
            aria-label="App"
            className="-mb-px flex h-full min-w-0 max-sm:hidden"
          >
            {NAV.map(({ to, label }) => (
              <Link
                key={to}
                to={to}
                activeOptions={{ exact: true }}
                className="flex h-full items-center border-b-2 border-transparent px-3 text-sm whitespace-nowrap text-mist transition-colors hover:text-ink data-[status=active]:border-teal data-[status=active]:font-medium data-[status=active]:text-ink"
              >
                {label}
              </Link>
            ))}
          </nav>

          <div className="ml-auto flex shrink-0 items-center gap-3">
            <span className="flex items-center gap-1.5 text-xs text-mist max-lg:hidden">
              <ShieldCheckIcon
                className="size-4 text-teal-ink"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              Files never leave this device
            </span>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 max-sm:pb-[calc(env(safe-area-inset-bottom)+104px)] sm:px-6 sm:py-10">
        <Outlet />
      </main>

      <TabBar />
    </div>
  )
}

/** Phones get the app's sections as a floating tab bar, in thumb reach. */
function TabBar() {
  return (
    <nav
      aria-label="App"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-30 px-3 pb-[max(12px,env(safe-area-inset-bottom))] sm:hidden"
    >
      <div className="pointer-events-auto mx-auto grid max-w-md grid-cols-5 gap-1 rounded-[22px] border border-line bg-surface/85 p-1.5 shadow-[0_8px_32px_rgb(0_0_0/0.12)] backdrop-blur-xl">
        {NAV.map(({ to, label, Icon }) => (
          <Link
            key={to}
            to={to}
            activeOptions={{ exact: true }}
            className="flex flex-col items-center gap-0.5 rounded-[16px] pt-1.5 pb-1 text-[11px] font-medium text-mist transition-[background-color,color,scale] duration-150 ease-out select-none active:scale-[0.96] data-[status=active]:bg-subtle data-[status=active]:text-ink"
          >
            <Icon
              className="size-[22px]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            {label}
          </Link>
        ))}
      </div>
    </nav>
  )
}
