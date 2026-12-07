import { createFileRoute } from "@tanstack/react-router"
import { VideoWorkspace } from "@/components/video-workspace"

export const Route = createFileRoute("/app/video")({
  head: () => ({ meta: [{ title: "Compress video · faili" }] }),
  component: VideoWorkspace,
})
