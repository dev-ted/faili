import { OPTIMIZE, seo } from "@/lib/seo"
import { createFileRoute } from "@tanstack/react-router"
import { Workspace } from "@/components/workspace"

export const Route = createFileRoute("/app/optimize")({
  head: () => seo(OPTIMIZE),
  component: () => <Workspace key="optimize" mode="optimize" />,
})
