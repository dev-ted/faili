import { CONVERT, seo } from "@/lib/seo"
import { createFileRoute } from "@tanstack/react-router"
import { Workspace } from "@/components/workspace"

export const Route = createFileRoute("/app/")({
  head: () => seo(CONVERT),
  component: () => <Workspace key="convert" mode="convert" />,
})
