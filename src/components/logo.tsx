import { cn } from "cn"

/** A file with a folded corner; the teal band is the weight it loses. */
export function Mark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={cn("size-6", className)}
    >
      <path
        d="M6.5 2.5h7.2L19 7.8v11.7a2 2 0 0 1-2 2H6.5a2 2 0 0 1-2-2v-15a2 2 0 0 1 2-2Z"
        fill="currentColor"
      />
      <path d="M13.7 2.5V6a1.8 1.8 0 0 0 1.8 1.8H19" fill="var(--paper)" />
      <rect x="7.5" y="15" width="8.5" height="3" rx="1.5" fill="var(--teal)" />
    </svg>
  )
}

export function Logo({ className }: { className?: string }) {
  return (
    <span
      className={cn("inline-flex items-center gap-1.5 text-ink", className)}
    >
      <Mark />
      <span className="text-[19px] font-semibold tracking-[-0.04em]">
        faili
      </span>
    </span>
  )
}
