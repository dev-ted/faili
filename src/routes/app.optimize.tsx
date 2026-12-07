import { createFileRoute } from "@tanstack/react-router"
import { Workspace } from "@/components/workspace"

export const Route = createFileRoute("/app/optimize")({
  head: () => ({ meta: [{ title: "Optimize images · faili" }] }),
  component: () => <Workspace key="optimize" mode="optimize" />,
})
