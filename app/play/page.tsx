import { readdir } from "node:fs/promises"
import path from "node:path"

import { BlurCollage } from "@/components/ui/BlurCollage"
import { CurtainNav } from "@/components/ui/CurtainNav"
import { HelixGallery } from "@/components/ui/HelixGallery"
import { HorizonFooter } from "@/components/ui/HorizonFooter"
import { PeelStack } from "@/components/ui/PeelStack"
import { RingGallery } from "@/components/ui/RingGallery"

const WORK_IMAGE_EXT = new Set([".png", ".jpg", ".jpeg", ".webp", ".gif", ".avif"])

async function workImages() {
  const dir = path.join(process.cwd(), "public", "work")
  const names = await readdir(dir)

  return names
    .filter((name) => WORK_IMAGE_EXT.has(path.extname(name).toLowerCase()))
    .sort((a, b) => a.localeCompare(b))
    .map((name) => ({
      src: `/work/${encodeURIComponent(name)}`,
      alt: path.parse(name).name.replace(/[-_]/g, " "),
    }))
}

function Section({
  title,
  note,
  children,
}: {
  title: string
  note: string
  children: React.ReactNode
}) {
  return (
    <section className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-6 py-16">
      <div className="max-w-md">
        <h2 className="text-sm font-medium">{title}</h2>
        <p className="text-sm text-muted-foreground">{note}</p>
      </div>
      {children}
    </section>
  )
}

export default async function PlayPage() {
  const images = await workImages()

  return (
    <CurtainNav>
      <main>
        <Section
          title="Blur Collage"
          note="A pinwheel of photos. Drag it like a dial."
        >
          <BlurCollage images={images} />
        </Section>
        <Section
          title="Peel Stack"
          note="A stack of prints. Drag a corner to turn the page."
        >
          <div className="flex justify-center">
            <PeelStack images={images} />
          </div>
        </Section>
        <Section
          title="Ring Gallery"
          note="Cards on a ring. Drag the ring, or scroll while the pointer is over it."
        >
          <RingGallery images={images} />
        </Section>
        <Section
          title="Helix Gallery"
          note="A column of frames. Drag to spin it, then click one to open it."
        >
          <HelixGallery images={images} />
        </Section>
      </main>
      <HorizonFooter
        heading="Horizon footer."
        image="/work/serial-experiments-lain-6.webp"
      />
    </CurtainNav>
  )
}
