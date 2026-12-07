import { HeadContent, Scripts, createRootRoute } from "@tanstack/react-router"
import { CrashPage, NotFoundPage } from "@/components/states"
import { HOME, SHARED_META } from "@/lib/seo"
import appCss from "../styles.css?url"

// Runs before paint so a saved theme never flashes the wrong one.
// Also flags that JS runs, so scroll reveals only hide things when they can show them again.
const themeScript = `document.documentElement.dataset.js="";try{var t=localStorage.getItem("faili:theme");if(t==="light"||t==="dark")document.documentElement.dataset.colorScheme=t}catch(e){}`

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      {
        name: "viewport",
        // viewport-fit=cover lets the installed app draw under the notch; safe-area padding keeps content clear.
        content: "width=device-width, initial-scale=1, viewport-fit=cover",
      },
      // Fallbacks; each page sets its own with seo().
      { title: HOME.title },
      { name: "description", content: HOME.description },
      ...SHARED_META,
      { name: "apple-mobile-web-app-title", content: "faili" },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
      { rel: "manifest", href: "/manifest.json" },
    ],
    scripts: [{ children: themeScript }],
  }),
  notFoundComponent: NotFoundPage,
  errorComponent: CrashPage,
  shellComponent: RootDocument,
})

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
        {/* Written here, not in head(): the router keeps one meta per name. */}
        <meta
          name="theme-color"
          content="#ffffff"
          media="(prefers-color-scheme: light)"
        />
        <meta
          name="theme-color"
          content="#0a0a0a"
          media="(prefers-color-scheme: dark)"
        />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  )
}
