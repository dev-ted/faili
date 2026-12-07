/** Where the site lives. Canonical URLs, the sitemap and share cards all point here. */
export const SITE = "https://faili.frontendted.co.za"

const SHARE_IMAGE = `${SITE}/og.png`

interface Page {
  /** Under ~60 characters so search results don't cut it off. */
  title: string
  /** Under ~160 characters: what the page does and why it's different. */
  description: string
  path: string
  keywords?: readonly string[]
  /** Pages that only show the visitor's own local data. */
  noindex?: boolean
}

/**
 * Everything a page needs for search and sharing: title, description,
 * canonical URL, Open Graph and Twitter cards. Child routes override the
 * root's tags by name, so each page calls this once in its `head`.
 */
export function seo({ title, description, path, keywords, noindex }: Page) {
  const url = SITE + path
  return {
    meta: [
      { title },
      { name: "description", content: description },
      ...(keywords ? [{ name: "keywords", content: keywords.join(", ") }] : []),
      {
        name: "robots",
        content: noindex
          ? "noindex, follow"
          : "index, follow, max-image-preview:large",
      },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:url", content: url },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
    ],
    links: [{ rel: "canonical", href: url }],
  }
}

/** Tags every page shares; pages add their own on top with seo(). */
export const SHARED_META = [
  { property: "og:site_name", content: "faili" },
  { property: "og:type", content: "website" },
  { property: "og:locale", content: "en_US" },
  { property: "og:image", content: SHARE_IMAGE },
  { property: "og:image:width", content: "1200" },
  { property: "og:image:height", content: "630" },
  {
    property: "og:image:alt",
    content:
      "faili: make images and videos lighter without them leaving your device",
  },
  { name: "twitter:card", content: "summary_large_image" },
  { name: "twitter:image", content: SHARE_IMAGE },
  { name: "application-name", content: "faili" },
  { name: "author", content: "faili" },
  { name: "format-detection", content: "telephone=no" },
]

// ── Page copy ──────────────────────────────────────────────────────────

export const HOME = {
  title: "Compress Images & Videos Free, No Upload | faili",
  description:
    "Free image and video compressor that runs in your browser. Convert JPG, PNG, WebP and AVIF, and shrink MP4 or MOV to any size. Files never leave your device.",
  path: "/",
  keywords: [
    "image compressor",
    "video compressor",
    "compress images online",
    "compress video online",
    "convert images to AVIF",
    "convert images to WebP",
    "reduce image size",
    "reduce video file size",
    "private image converter",
    "no upload image compressor",
    "offline image compressor",
    "free online file compressor",
  ],
} as const

export const CONVERT = {
  title: "Convert Images to AVIF, WebP, JPG or PNG Free | faili",
  description:
    "Convert JPG, PNG, GIF, BMP, SVG, WebP and AVIF to AVIF, WebP, JPG or PNG in your browser. Batch up to 20 images, set quality and size. No upload, no sign-up.",
  path: "/app",
  keywords: [
    "image converter",
    "convert PNG to AVIF",
    "convert JPG to WebP",
    "convert PNG to JPG",
    "convert WebP to PNG",
    "convert SVG to PNG",
    "batch image converter",
    "AVIF converter",
    "WebP converter",
    "online image converter no upload",
  ],
} as const

export const OPTIMIZE = {
  title: "Compress Images Without Losing Quality, Free | faili",
  description:
    "Shrink JPG, PNG, WebP, AVIF and SVG files with MozJPEG, OxiPNG and SVGO, right in your browser. Same format, smaller size, nothing uploaded.",
  path: "/app/optimize",
  keywords: [
    "compress JPG",
    "compress PNG",
    "optimize images",
    "lossless image compression",
    "reduce image size without losing quality",
    "MozJPEG online",
    "OxiPNG online",
    "SVG optimizer",
    "image optimizer for web",
    "TinyPNG alternative",
  ],
} as const

export const VIDEO = {
  title: "Compress Video to 10 MB or Any Size, Free | faili",
  description:
    "Reduce MP4, MOV, WebM and MKV file size in your browser. Pick a target like 10 MB for Discord or 25 MB for email. No upload, no watermark, no sign-up.",
  path: "/app/video",
  keywords: [
    "video compressor",
    "compress video to 10MB",
    "compress video for Discord",
    "compress video for email",
    "reduce video file size",
    "compress MP4",
    "compress MOV",
    "convert MOV to MP4",
    "video compressor no watermark",
    "compress video online no upload",
  ],
} as const

export const OVERVIEW = {
  title: "Overview · faili",
  description:
    "How much faili has saved you: bytes, files and formats, worked out from the history kept in your own browser.",
  path: "/app/overview",
  noindex: true,
} as const

export const HISTORY = {
  title: "History · faili",
  description:
    "Images and videos you've converted or compressed with faili, kept only in this browser so you can download them again.",
  path: "/app/history",
  noindex: true,
} as const
