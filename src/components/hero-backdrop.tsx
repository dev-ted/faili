/** A slowly drifting teal mesh behind the header and hero. Transform only, so it stays on the GPU. */
export function HeroBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[min(1100px,100svh+200px)] overflow-hidden [mask-image:linear-gradient(to_bottom,black_55%,transparent)]"
    >
      <div className="absolute inset-0 opacity-50 blur-[90px] dark:opacity-30">
        <span className="absolute top-[-10%] left-[12%] size-[38vw] max-w-[560px] animate-[faili-drift-a_22s_var(--ease-in-out)_infinite_alternate] rounded-full bg-teal/60" />
        <span className="absolute top-[18%] right-[8%] size-[32vw] max-w-[480px] animate-[faili-drift-b_26s_var(--ease-in-out)_infinite_alternate] rounded-full bg-[color-mix(in_oklab,var(--teal)_45%,white)]" />
        <span className="absolute top-[40%] left-[38%] size-[26vw] max-w-[400px] animate-[faili-drift-c_30s_var(--ease-in-out)_infinite_alternate] rounded-full bg-teal-ink/40" />
      </div>
    </div>
  )
}

/** The same mesh, standing still, for panels further down the page. Fills its positioned parent. */
export function Mesh() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
    >
      <div className="absolute inset-0 opacity-80 blur-[70px] dark:opacity-40">
        <span className="absolute -top-1/4 -left-[10%] size-[60%] rounded-full bg-teal/55" />
        <span className="absolute top-[30%] -right-[15%] size-[55%] rounded-full bg-[color-mix(in_oklab,var(--teal)_40%,white)] dark:bg-teal-ink/60" />
        <span className="absolute -bottom-1/3 left-[30%] size-[50%] rounded-full bg-coral/25" />
      </div>
    </div>
  )
}
