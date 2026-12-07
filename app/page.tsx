import { readdir } from "node:fs/promises"
import path from "node:path"
import dynamic from "next/dynamic"

const HelixGallery = dynamic(
  () =>
    import("@/components/ui/HelixGallery").then((mod) => mod.HelixGallery),
  {
    ssr: false,
    loading: () => <div className="h-[560px] w-full" aria-hidden />,
  },
)

const WORK_IMAGE_EXT = new Set([".png", ".jpg", ".jpeg", ".webp", ".gif", ".avif"])

async function workImages() {
  const dir = path.join(process.cwd(), "public", "work")
  const names = await readdir(dir)

  return names
    .filter((name) => WORK_IMAGE_EXT.has(path.extname(name).toLowerCase()))
    .sort((a, b) => a.localeCompare(b))
    .map((name) => ({
      src: `/work/${name}`,
      alt: path.parse(name).name.replace(/[-_]/g, " "),
    }))
}

export default async function Page() {
  const images = await workImages()
  // Enough cards for a dense helix without 46 DOM nodes + RAF work.
  const slots = Math.min(24, Math.max(images.length * 2, images.length))

  return (
    <main className="flex min-h-svh flex-col items-center gap-6 px-6 pb-10 pt-8">
      <div className="flex flex-col items-center gap-3">
        <img
          src="/Fox_g_design.png"
          alt=""
          width={544}
          height={544}
          className="size-28"
        />
        <h4 className="text-sm font-medium">Fox&apos;s Graphic Design</h4>
      </div>
      <HelixGallery
        images={images}
        className="w-full"
        height={560}
        slots={slots}
        entranceDuration={0.01}
      />
    </main>
  )
}
