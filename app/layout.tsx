import { readFileSync } from "node:fs"
import path from "node:path"
import type { Metadata } from "next"
import { Inter } from "next/font/google"

import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { cn } from "@/lib/utils";

const foxIconHref = `data:image/png;base64,${readFileSync(path.join(process.cwd(), "public/fox-icon.png")).toString("base64")}`

export const metadata: Metadata = {
  title: "Fox's Graphic Design",
  description: "Graphic design portfolio by Fox.",
  icons: {
    icon: [{ url: foxIconHref, type: "image/png", sizes: "32x32" }],
    shortcut: [foxIconHref],
  },
}

const sans = Inter({ subsets: ["latin"], variable: "--font-sans" })

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn("antialiased font-sans", sans.variable)}
    >
      <body>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  )
}
