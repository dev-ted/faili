import type * as React from "react"
import {
  Link,
  useRouter,
  type ErrorComponentProps,
} from "@tanstack/react-router"
import { Button, buttonVariants } from "@/components/ui/button"
import { cn } from "cn"

type Tone = "empty" | "off" | "error" | "missing"

const FILE =
  "M6.5 2.5h7.2L19 7.8v11.7a2 2 0 0 1-2 2H6.5a2 2 0 0 1-2-2v-15a2 2 0 0 1 2-2Z"

/** Three stacked files; the front one floats. Its band says what's going on. */
export function FileStack({ tone = "empty" }: { tone?: Tone }) {
  const band =
    tone === "error"
      ? "var(--coral)"
      : tone === "off"
        ? "var(--mist)"
        : "var(--teal)"

  return (
    <div aria-hidden="true" className="relative h-28 w-32">
      <svg
        viewBox="0 0 24 24"
        className="absolute top-3 left-0 size-20 -rotate-12 text-line"
      >
        <path
          d={FILE}
          fill="var(--subtle)"
          stroke="currentColor"
          strokeWidth="0.6"
        />
      </svg>
      <svg
        viewBox="0 0 24 24"
        className="absolute top-3 right-0 size-20 rotate-12 text-line"
      >
        <path
          d={FILE}
          fill="var(--subtle)"
          stroke="currentColor"
          strokeWidth="0.6"
        />
      </svg>
      <svg
        viewBox="0 0 24 24"
        className="absolute left-1/2 size-24 -translate-x-1/2 animate-[faili-float_3.6s_var(--ease-in-out)_infinite_alternate] text-ink drop-shadow-[0_12px_16px_rgb(0_0_0/0.12)]"
      >
        {tone === "missing" ? (
          <path
            d={FILE}
            fill="var(--surface)"
            stroke="currentColor"
            strokeWidth="0.8"
            strokeDasharray="1.6 1.2"
          />
        ) : (
          <>
            <path d={FILE} fill="currentColor" />
            <path
              d="M13.7 2.5V6a1.8 1.8 0 0 0 1.8 1.8H19"
              fill="var(--paper)"
            />
            <rect x="7.5" y="15" width="8.5" height="3" rx="1.5" fill={band} />
          </>
        )}
      </svg>
    </div>
  )
}

/** A centered state card: picture, one line of title, a short explanation, actions. */
export function StateCard({
  tone = "empty",
  title,
  children,
  actions,
  className,
}: {
  tone?: Tone
  title: string
  children: React.ReactNode
  actions?: React.ReactNode
  className?: string
}) {
  return (
    <div
      role={tone === "error" ? "alert" : undefined}
      className={cn(
        "flex flex-col items-center gap-5 rounded-[20px] border border-line bg-surface px-6 py-10 text-center shadow-card sm:px-10",
        className
      )}
    >
      <FileStack tone={tone} />
      <div className="flex max-w-[44ch] flex-col gap-2">
        <h2 className="text-xl font-semibold tracking-[-0.03em]">{title}</h2>
        <div className="text-mist">{children}</div>
      </div>
      {actions && (
        <div className="flex flex-wrap justify-center gap-2">{actions}</div>
      )}
    </div>
  )
}

/** Full-page frame for 404 and crash screens. */
export function PageState({
  code,
  children,
}: {
  code: string
  children: React.ReactNode
}) {
  return (
    <main className="relative isolate flex min-h-svh flex-col items-center justify-center overflow-hidden px-4 py-16">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 -z-10 -translate-x-1/2 -translate-y-1/2 font-mono text-[min(42vw,420px)] leading-none font-medium tracking-[-0.06em] text-ink/[0.04] select-none"
      >
        {code}
      </span>
      <div className="w-full max-w-md">{children}</div>
    </main>
  )
}

export function NotFoundPage() {
  return (
    <PageState code="404">
      <StateCard
        tone="missing"
        title="This page weighs nothing. It doesn't exist."
        actions={
          <>
            <Link to="/" className={buttonVariants({ size: "sm" })}>
              Go home
            </Link>
            <Link
              to="/app"
              className={buttonVariants({ variant: "secondary", size: "sm" })}
            >
              Open faili
            </Link>
          </>
        }
      >
        The link may be old or mistyped. Your files are fine: they never left
        your device.
      </StateCard>
    </PageState>
  )
}

export function CrashPage({ error, reset }: ErrorComponentProps) {
  const router = useRouter()
  const message =
    error instanceof Error && error.message ? error.message : String(error)

  return (
    <PageState code="!">
      <StateCard
        tone="error"
        title="Something broke on this page"
        actions={
          <>
            <Button
              size="sm"
              onClick={() => {
                reset()
                void router.invalidate()
              }}
            >
              Try again
            </Button>
            <Link
              to="/"
              className={buttonVariants({ variant: "secondary", size: "sm" })}
            >
              Go home
            </Link>
          </>
        }
      >
        <p>
          It's a bug in faili, not your files: nothing was uploaded, and files
          you've already downloaded are safe.
        </p>
        <p className="mt-4 rounded-[10px] bg-subtle px-3 py-2 text-left font-mono text-xs break-words text-ink">
          {message}
        </p>
      </StateCard>
    </PageState>
  )
}
