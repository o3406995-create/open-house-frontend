import type { ReactNode } from "react"
import { cn } from "@/lib/utils"
import { DEFAULT_PAGE_WIDTH, type PageWidth } from "./pageWidth"

interface ContentLayoutProps {
  children: ReactNode
  // Pages designed edge to edge (the search page hero and map) skip the grid and its padding
  fullBleed?: boolean
  // How wide the strip of content is (see pageWidth.ts)
  width?: PageWidth
}

// 4 columns on a phone, 12 from the sm breakpoint. Side padding applies at every width.
const GRID_CLASS =
  "grid h-full flex-1 grid-cols-4 gap-x-4 px-4 max-sm:pb-10 sm:grid-cols-12 sm:py-2"

const CONTENT_CLASS = "col-span-4 min-w-0 sm:col-span-12"

const FULL_BLEED_CLASS = "flex min-w-0 flex-1 flex-col"

// The strip: as wide as the page allows, in the middle, with the same space above and below on every page. The pages
// themselves do not set a width or a space at their sides: the grid above already has them.
const STRIP_CLASS = "mx-auto w-full py-4"

const STRIP_WIDTH_CLASS = {
  narrow: "max-w-3xl",
  medium: "max-w-5xl",
  wide: "max-w-7xl",
} as const

export default function ContentLayout({ children, fullBleed = false, width = DEFAULT_PAGE_WIDTH }: ContentLayoutProps) {
  if (fullBleed) {
    return <div className={FULL_BLEED_CLASS}>{children}</div>
  }

  return (
    <div className={GRID_CLASS}>
      <div className={CONTENT_CLASS}>
        {width === "plain" ? children : <div className={cn(STRIP_CLASS, STRIP_WIDTH_CLASS[width])}>{children}</div>}
      </div>
    </div>
  )
}
