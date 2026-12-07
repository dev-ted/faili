import type * as React from "react"
import { Link, createFileRoute } from "@tanstack/react-router"
import { ArrowRightIcon, CheckIcon, DownloadIcon, MenuIcon } from "lucide-react"
import {
  Menu,
  MenuContent,
  MenuGroupLabel,
  MenuItem,
  MenuItemIndicator,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
} from "@ui-sdk/react/menu"
import { Hint } from "@/components/ui/hint"
import { HeroBackdrop, Mesh } from "@/components/hero-backdrop"
import { Lighter } from "@/components/lighter"
import { Logo } from "@/components/logo"
import { THEMES, ThemeToggle, useTheme } from "@/components/theme-toggle"
import { ProcessLog, Scale, useWeigh } from "@/components/scale"
import { SiteFooter } from "@/components/site-footer"
import { buttonVariants } from "@/components/ui/button"
import { formatBytes } from "@/lib/formats"
import { stagger, useReveal } from "@/lib/use-reveal"
import { HOME, SITE, seo } from "@/lib/seo"
import { cn } from "cn"

export const Route = createFileRoute("/")({
  head: () => ({
    ...seo(HOME),
    scripts: [APP_SCHEMA, faqSchema()].map((data) => ({
      type: "application/ld+json",
      children: JSON.stringify(data),
    })),
  }),
  component: Landing,
})

// Structured data: lets search engines show faili as a free web app, and the
// questions below as expandable answers.
const APP_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "faili",
  url: SITE,
  description: HOME.description,
  applicationCategory: "MultimediaApplication",
  operatingSystem: "Any (runs in a web browser)",
  browserRequirements: "Requires a modern browser with WebAssembly",
  isAccessibleForFree: true,
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  image: `${SITE}/og.png`,
  featureList: [
    "Convert JPG, PNG, GIF, BMP, SVG, WebP and AVIF to AVIF, WebP, JPG or PNG",
    "Optimize images with MozJPEG, OxiPNG and SVGO",
    "Compress MP4, MOV, WebM and MKV videos to a target file size",
    "Batch processing of up to 20 files",
    "Works offline; files are never uploaded",
  ],
}

function faqSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ.map(({ q, a }) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a },
    })),
  }
}

const TOOLS = [
  {
    name: "Convert",
    wide: true,
    Visual: ConvertVisual,
    to: "/app",
    cta: "Convert images",
    body: "Turn JPG, PNG, GIF, BMP, SVG, WebP and AVIF into AVIF, WebP, JPG or PNG. Pick a quality, cap the size for the web, and download the batch as a ZIP.",
  },
  {
    name: "Optimize",
    wide: false,
    Visual: OptimizeVisual,
    to: "/app/optimize",
    cta: "Optimize images",
    body: "Same image format, fewer bytes. MozJPEG for JPGs, OxiPNG for PNGs, SVGO for SVGs. If a file can't get any smaller, you get the original back.",
  },
  {
    name: "History",
    wide: false,
    Visual: HistoryVisual,
    to: "/app/history",
    cta: "See your history",
    body: "Every image and video you finish is kept in your browser's own storage, so you can download it again. Switch it off whenever you like.",
  },
  {
    name: "Compress video",
    wide: true,
    Visual: VideoVisual,
    to: "/app/video",
    cta: "Compress a video",
    body: "Shrink MP4, MOV, WebM and MKV, keeping the format or switching to MP4 or WebM. Aim for a quality, or for a size like 10 MB and it lands just under.",
  },
] as const

const IMAGE_FORMATS = ["JPG", "PNG", "WebP", "AVIF", "SVG", "GIF", "BMP"]
const OPTIMIZABLE = new Set(["JPG", "PNG", "WebP", "AVIF", "SVG"])
const VIDEO_FORMATS = ["MP4", "MOV", "WebM", "MKV"]

const FAQ = [
  {
    q: "Are my files really not uploaded?",
    a: "Yes. faili is a static page: once it loads, every image and video is processed inside your browser tab. Open your browser's network panel while a file is working and you'll see no requests. It keeps working with Wi-Fi turned off.",
  },
  {
    q: "How do I get a video under 10 MB?",
    a: "Open Compress video, choose File size and pick 10 MB, or type any size. faili works out the bitrate from the video's length and lowers the resolution if it has to, so the result lands just under the limit. 10 MB fits Discord, 25 MB fits most email.",
  },
  {
    q: "Why did a file get bigger?",
    a: "A file that's already well compressed can grow when it's re-encoded at a higher quality. When the format stays the same, faili checks for this and hands back the original. Otherwise, lower the quality, pick another format, or set a file size for videos.",
  },
  {
    q: "Which format should I pick?",
    a: "For images: AVIF for the smallest files on the web, WebP when you need fast encoding, JPG for email and older apps, PNG for screenshots and logos. For video: MP4 plays everywhere, WebM is often smaller on the web, and Keep leaves each video in its own format.",
  },
  {
    q: "How big a video can it handle?",
    a: "Clips from a phone or camera are fine, including 4K. The finished video is held in memory until you download it, so very long recordings of several gigabytes can run out of room on smaller devices. Videos are encoded one at a time and keep going while you switch pages.",
  },
  {
    q: "What about metadata like location?",
    a: "It's removed. faili re-encodes the pixels rather than copying the file, so camera details, GPS location and other tags don't come along. Photos and portrait videos are kept upright, so nothing comes out sideways.",
  },
]

const section = "mx-auto w-full max-w-5xl px-4 sm:px-6"

const SECTIONS = [
  ["#inside", "How it works"],
  ["#tools", "Tools"],
  ["#questions", "Questions"],
] as const

function Landing() {
  const scale = useWeigh()
  useReveal()

  return (
    <div className="relative isolate bg-paper">
      <HeroBackdrop />
      <header className={`${section} flex items-center justify-between py-5`}>
        <Link to="/" aria-label="faili home" className="rounded-md">
          <Logo />
        </Link>
        <nav aria-label="Main" className="flex items-center gap-1">
          {SECTIONS.map(([href, label]) => (
            <a
              key={href}
              href={href}
              className={buttonVariants({
                variant: "ghost",
                size: "sm",
                className: "max-md:hidden",
              })}
            >
              {label}
            </a>
          ))}
          <span className="mx-1 max-md:hidden">
            <ThemeToggle />
          </span>
          <Link
            to="/app"
            className={buttonVariants({ size: "sm", className: "max-md:mr-1" })}
          >
            Open faili
          </Link>
          <SectionMenu />
        </nav>
      </header>

      <main>
        <section>
          <div
            className={`${section} flex flex-col items-center gap-12 pt-14 pb-20 text-center sm:pt-20`}
          >
            <div className="flex flex-col items-center gap-8">
              <h1 className="flex flex-col items-center font-semibold">
                <span className="text-3xl tracking-[-0.035em] sm:text-5xl">
                  Make images and videos
                </span>
                <Lighter
                  heavy={scale.state.status === "working" || !scale.last}
                  label={
                    scale.state.status === "working" || !scale.last
                      ? `weighing ${scale.state.status === "working" ? scale.state.name : ""}…`
                      : `${formatBytes(scale.last.inBytes)} → ${formatBytes(scale.last.outBytes)}`
                  }
                />
                <span className="mt-5 max-w-[18ch] text-3xl tracking-[-0.035em] text-mist sm:text-5xl">
                  without them leaving your device
                </span>
              </h1>
              <p className="max-w-[46ch] text-lg text-mist">
                Convert and optimize images. Compress videos to any size. It all
                runs in your browser, so nothing is ever uploaded.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <Link to="/app" className={buttonVariants({ size: "lg" })}>
                  Open faili
                </Link>
                <a
                  href="#scale"
                  className={buttonVariants({ variant: "ghost", size: "lg" })}
                >
                  Try it on an image
                </a>
              </div>
            </div>
            <div id="scale" className="w-full max-w-3xl scroll-mt-6 text-left">
              <Scale
                {...scale}
                onFile={(file) => void scale.weigh(file, true)}
              />
            </div>
          </div>
        </section>

        <section
          id="inside"
          className="scroll-mt-6 bg-subtle/70 py-20 sm:py-28 dark:bg-surface/50"
        >
          <div
            className={`${section} grid items-center gap-10 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]`}
          >
            <div data-reveal className="flex flex-col gap-4">
              <h2 className="text-4xl font-semibold tracking-[-0.035em] sm:text-[40px]">
                What just happened
              </h2>
              <p className="max-w-[44ch] text-mist">
                The numbers above aren't a mock-up. Your browser drew that
                sample, then ran it through libavif, compiled to WebAssembly, in
                a background thread. This is the log of that run.
              </p>
              <p className="max-w-[44ch] text-mist">
                Drop your own image on the scale and the log follows it. Videos
                take the same route through your browser's built-in video
                encoder, which uses your device's video hardware when it has
                some.
              </p>
            </div>
            <div data-reveal style={stagger(2)}>
              <ProcessLog result={scale.last} />
            </div>
          </div>
        </section>

        <section id="tools" className="scroll-mt-6 py-20 sm:py-28">
          <div className={section}>
            <h2
              data-reveal
              className="mb-10 text-4xl font-semibold tracking-[-0.035em] sm:text-[40px]"
            >
              Four tools
            </h2>
            <ul className="grid gap-4 md:grid-cols-3">
              {TOOLS.map(({ name, to, cta, body, wide, Visual }, i) => (
                <li
                  key={name}
                  data-reveal
                  style={stagger(i)}
                  className={cn(wide && "md:col-span-2")}
                >
                  <Link
                    to={to}
                    className="group flex h-full pressable flex-col gap-6 rounded-[24px] border border-line bg-surface p-3 shadow-card transition-[border-color] duration-200 hover:border-ink/20"
                  >
                    <div
                      aria-hidden="true"
                      className="grid h-44 place-items-center overflow-hidden rounded-[16px] bg-subtle px-5"
                    >
                      <Visual />
                    </div>
                    <div className="flex flex-1 flex-col gap-2 px-3 pb-3">
                      <h3 className="text-2xl font-semibold tracking-[-0.03em]">
                        {name}
                      </h3>
                      <p className="max-w-[52ch] text-mist">{body}</p>
                      <span className="mt-auto pt-2 text-sm font-medium text-teal-ink underline-offset-4 group-hover:underline">
                        {cta}
                      </span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="pb-20 sm:pb-28">
          <div className={section}>
            <div
              data-reveal
              className="relative isolate overflow-hidden rounded-[28px] border border-line px-5 py-10 sm:px-10 sm:py-14"
            >
              <Mesh />
              <div className="grid gap-10 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
                <div className="flex flex-col gap-4">
                  <h2 className="text-4xl font-semibold tracking-[-0.035em] sm:text-[40px]">
                    What it reads
                  </h2>
                  <p className="max-w-[44ch] text-ink/75">
                    Images convert to AVIF, WebP, JPG or PNG. Optimize keeps the
                    format, so it skips GIF and BMP: re-saving those would lose
                    animation or barely help.
                  </p>
                  <p className="max-w-[44ch] text-ink/75">
                    Videos come out as MP4 or WebM, or stay in their own format.
                    What's inside has to be something your browser can play.
                  </p>
                </div>
                <div className="flex flex-col gap-3">
                  <FormatGroup title="Images" count={IMAGE_FORMATS.length}>
                    {IMAGE_FORMATS.map((name, i) => (
                      <FormatChip key={name} name={name} index={i}>
                        Convert
                        {OPTIMIZABLE.has(name) && (
                          <span className="text-mist">, optimize</span>
                        )}
                      </FormatChip>
                    ))}
                  </FormatGroup>
                  <FormatGroup title="Video" count={VIDEO_FORMATS.length}>
                    {VIDEO_FORMATS.map((name, i) => (
                      <FormatChip key={name} name={name} index={i}>
                        Compress
                      </FormatChip>
                    ))}
                  </FormatGroup>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section
          id="questions"
          className="scroll-mt-6 border-t border-line py-20 sm:py-28"
        >
          <div
            className={`${section} grid items-start gap-10 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]`}
          >
            <div
              data-reveal
              className="flex flex-col gap-4 md:sticky md:top-24"
            >
              <h2 className="text-4xl font-semibold tracking-[-0.035em] sm:text-[40px]">
                Questions
              </h2>
              <p className="max-w-[36ch] text-mist">
                Privacy, sizes and formats, in short answers. The rest you can
                check yourself: it all runs in this tab.
              </p>
            </div>
            <div className="flex flex-col gap-2">
              {FAQ.map((item, i) => (
                <details
                  key={item.q}
                  data-reveal
                  style={stagger(i)}
                  className="group rounded-[16px] border border-line bg-surface px-5 transition-[border-color,box-shadow] duration-200 open:border-ink/15 open:shadow-card"
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-medium [&::-webkit-details-marker]:hidden">
                    {item.q}
                    <span
                      aria-hidden="true"
                      className="grid size-7 shrink-0 place-items-center rounded-full bg-subtle text-mist transition-[rotate,background-color,color] duration-200 ease-(--ease-out) group-open:rotate-45 group-open:bg-ink group-open:text-paper"
                    >
                      +
                    </span>
                  </summary>
                  <p className="max-w-[65ch] pb-5 text-mist">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="pb-20 sm:pb-28">
          <div className={section}>
            <div
              data-reveal
              className="relative isolate flex flex-col items-center gap-6 overflow-hidden rounded-[28px] border border-line px-6 py-16 text-center sm:py-20"
            >
              <Mesh />
              <h2 className="max-w-[18ch] text-4xl font-semibold tracking-[-0.035em] sm:text-5xl">
                Make something lighter
              </h2>
              <p className="max-w-[42ch] text-ink/75">
                Drop in an image or a video. It's done on this device, and
                nothing is uploaded.
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                <Link to="/app" className={buttonVariants({ size: "lg" })}>
                  Open faili
                </Link>
                <Link
                  to="/app/video"
                  className={buttonVariants({
                    variant: "secondary",
                    size: "lg",
                  })}
                >
                  Compress a video
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter weighed={scale.last} />
    </div>
  )
}

/** Phones: the section links and the theme, which don't fit in the header, in a menu at the edge. */
function SectionMenu() {
  const [theme, setTheme] = useTheme()
  const item =
    "flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-[15px] outline-none data-highlighted:bg-subtle"
  return (
    <Menu>
      <Hint label="Menu">
        <MenuTrigger
          aria-label="Menu"
          className={buttonVariants({
            variant: "ghost",
            size: "icon",
            className: "md:hidden",
          })}
        >
          <MenuIcon className="size-5" aria-hidden="true" />
        </MenuTrigger>
      </Hint>
      <MenuContent
        align="end"
        sideOffset={8}
        className="z-50 flex min-w-48 origin-(--transform-origin) flex-col rounded-[16px] border border-line bg-surface p-1.5 shadow-[0_12px_40px_rgb(0_0_0/0.14)] transition-[opacity,scale] duration-150 ease-(--ease-out) outline-none data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0"
      >
        {SECTIONS.map(([href, label]) => (
          <MenuItem key={href} render={<a href={href} />} className={item}>
            {label}
          </MenuItem>
        ))}
        <MenuSeparator className="mx-1.5 my-1.5 h-px bg-line" />
        <MenuRadioGroup value={theme} onValueChange={(next) => setTheme(next)}>
          <MenuGroupLabel className="px-3 pt-1 pb-1.5 text-xs text-mist">
            Theme
          </MenuGroupLabel>
          {THEMES.map(({ value, label, Icon }) => (
            <MenuRadioItem key={value} value={value} className={item}>
              <Icon className="size-4 text-mist" aria-hidden="true" />
              {label}
              <MenuItemIndicator className="ml-auto">
                <CheckIcon className="size-4" aria-hidden="true" />
              </MenuItemIndicator>
            </MenuRadioItem>
          ))}
        </MenuRadioGroup>
      </MenuContent>
    </Menu>
  )
}

function FormatGroup({
  title,
  count,
  children,
}: {
  title: string
  count: number
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-3 rounded-[20px] border border-line bg-surface/70 p-4 backdrop-blur-md">
      <h3 className="flex items-baseline justify-between font-medium">
        {title}
        <span className="font-mono text-xs text-mist">{count} formats</span>
      </h3>
      <ul className="flex flex-wrap gap-2">{children}</ul>
    </div>
  )
}

function FormatChip({
  name,
  index,
  children,
}: {
  name: string
  index: number
  children: React.ReactNode
}) {
  return (
    <li
      data-reveal
      style={stagger(index + 2)}
      className="flex items-center gap-3 rounded-full border border-line bg-surface py-1.5 pr-4 pl-1.5"
    >
      <span className="grid h-7 min-w-12 place-items-center rounded-full bg-subtle px-2 font-mono text-xs">
        .{name.toLowerCase()}
      </span>
      <span className="text-sm">{children}</span>
    </li>
  )
}

// ── Tool card pictures: each shows what the tool does, drawn in the UI's own parts.
const chip =
  "rounded-full border border-line bg-surface px-2.5 py-1 font-mono text-xs whitespace-nowrap sm:px-3 sm:text-[13px]"

function ConvertVisual() {
  return (
    <div className="flex w-full max-w-md items-center gap-4">
      <div className="grid flex-1 grid-cols-2 gap-1.5 text-center sm:flex sm:flex-wrap sm:justify-end">
        {["jpg", "png", "gif", "bmp", "svg", "webp"].map((f) => (
          <span key={f} className={cn(chip, "text-mist")}>
            .{f}
          </span>
        ))}
      </div>
      <ArrowRightIcon className="size-5 shrink-0 text-mist" />
      <div className="grid flex-1 grid-cols-2 gap-1.5 text-center sm:flex sm:flex-wrap">
        {["avif", "webp", "jpg", "png"].map((f, i) => (
          <span
            key={f}
            className={cn(chip, i === 0 && "border-ink bg-ink text-paper")}
          >
            .{f}
          </span>
        ))}
      </div>
    </div>
  )
}

function OptimizeVisual() {
  return (
    <div className="flex w-full flex-col gap-3 font-mono text-xs">
      <SizeBar label="photo.jpg" size="2.4 MB" width="100%" />
      <SizeBar label="photo.jpg" size="610 KB" width="26%" accent />
    </div>
  )
}

function SizeBar({
  label,
  size,
  width,
  accent,
}: {
  label: string
  size: string
  width: string
  accent?: boolean
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex justify-between text-mist">
        <span>{label}</span>
        <span className={cn(accent && "text-ink")}>{size}</span>
      </div>
      <div className="h-2 rounded-full bg-line/60">
        {accent ? (
          // Starts as long as the original, then shrinks to its own size.
          <div
            className="reveal-clip h-full bg-teal"
            style={
              {
                "--clip": `calc(100% - ${width})`,
                "--clip-from": "0%",
              } as React.CSSProperties
            }
          />
        ) : (
          <div className="h-full rounded-full bg-mist/50" style={{ width }} />
        )}
      </div>
    </div>
  )
}

function HistoryVisual() {
  const rows = [
    { name: "beach.avif", size: "17 KB", tone: "from-teal/60 to-coral/50" },
    { name: "clip.mp4", size: "9.7 MB", tone: "from-ink/70 to-ink/40" },
    { name: "logo.webp", size: "4 KB", tone: "from-teal/80 to-teal/40" },
  ]
  return (
    <ul className="flex w-full flex-col gap-1.5">
      {rows.map((r) => (
        <li
          key={r.name}
          className="flex items-center gap-3 rounded-[12px] border border-line bg-surface p-1.5 pr-3"
        >
          <span
            className={cn("size-7 rounded-[8px] bg-linear-to-br", r.tone)}
          />
          <span className="flex-1 truncate text-sm">{r.name}</span>
          <span className="font-mono text-xs text-mist">{r.size}</span>
          <DownloadIcon className="size-3.5 text-mist" />
        </li>
      ))}
    </ul>
  )
}

function VideoVisual() {
  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <div className="flex justify-center gap-1.5">
        {["10 MB", "25 MB", "50 MB", "100 MB"].map((t, i) => (
          <span
            key={t}
            className={cn(chip, i === 0 && "border-ink bg-ink text-paper")}
          >
            {t}
          </span>
        ))}
      </div>
      <div className="flex flex-col gap-1.5 font-mono text-xs">
        <div className="relative h-2 rounded-full bg-line/60">
          <div
            className="reveal-clip h-full bg-teal"
            style={{ "--clip": "13%" } as React.CSSProperties}
          />
          <span className="absolute -top-1 bottom-[-4px] left-[90%] w-px bg-ink" />
        </div>
        <div className="flex justify-between text-mist">
          <span>clip.mov, 64 MB</span>
          <span className="text-ink">9.7 MB, under 10 MB</span>
        </div>
      </div>
    </div>
  )
}
