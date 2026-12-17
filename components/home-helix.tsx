"use client"

import { useState } from "react"
import dynamic from "next/dynamic"
import type { HelixImage } from "@/components/ui/HelixGallery"

const HelixGallery = dynamic(
  () =>
    import("@/components/ui/HelixGallery").then((mod) => mod.HelixGallery),
  {
    ssr: false,
    loading: () => <div className="h-[560px] w-full" aria-hidden />,
  },
)

function shuffle<T>(items: T[]) {
  const next = [...items]
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[next[i], next[j]] = [next[j], next[i]]
  }
  return next
}

export function HomeHelix({
  images,
  slots,
}: {
  images: HelixImage[]
  slots: number
}) {
  const [ordered] = useState(() => shuffle(images))

  return (
    <HelixGallery
      images={ordered}
      className="w-full"
      height={560}
      slots={slots}
      entranceDuration={0.01}
    />
  )
}
