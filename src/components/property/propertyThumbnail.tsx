import { useState } from "react"
import { ImageOff } from "lucide-react"

interface PropertyThumbnailProps {
  src: string | null
}

// The picture of a property in a list, or a grey box when there is none. The address is data from outside, so when the
// picture cannot be loaded the box takes its place, and not a broken image.
export default function PropertyThumbnail({ src }: PropertyThumbnailProps) {
  // The address that could not be loaded, so that a picture with another address gets its own try
  const [failedSrc, setFailedSrc] = useState<string | null>(null)

  if (src && failedSrc !== src) {
    return (
      <img
        src={src}
        alt=""
        loading="lazy"
        decoding="async"
        className="h-14 w-20 shrink-0 rounded-lg bg-slate-100 object-cover"
        onError={() => setFailedSrc(src)}
      />
    )
  }

  return (
    <div className="flex h-14 w-20 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-400">
      <ImageOff className="h-5 w-5" aria-hidden="true" />
    </div>
  )
}
