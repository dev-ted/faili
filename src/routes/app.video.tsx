import { VIDEO, seo } from "@/lib/seo"
import { createFileRoute } from "@tanstack/react-router"
import { VideoWorkspace } from "@/components/video-workspace"

export const Route = createFileRoute("/app/video")({
  head: () => seo(VIDEO),
  component: VideoWorkspace,
})
