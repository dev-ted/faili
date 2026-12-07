import { createFileRoute } from "@tanstack/react-router"
import { Workspace } from "@/components/workspace"

export const Route = createFileRoute("/app/")({
  head: () => ({ meta: [{ title: "Convert images · faili" }] }),
  component: () => <Workspace key="convert" mode="convert" />,
})
