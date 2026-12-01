import { useState } from "react"
import { agentInitials, toSafeWebHref } from "@/utils/agentDirectory"
import { agentDirectoryConstants as C } from "@/common/constants"

interface AgentAvatarProps {
  name: string
  imageUrl: string | null
  size?: "sm" | "lg"
}

// Whole class names, so that Tailwind finds them
const SIZES = {
  sm: "h-12 w-12 text-sm",
  lg: "h-24 w-24 text-2xl",
} as const

// The picture of an agent, or the first letters of the name. The picture is data from outside: it is shown only when
// its address is http or https, and the letters take its place when it cannot be loaded.
export default function AgentAvatar({ name, imageUrl, size = "sm" }: AgentAvatarProps) {
  // The address that could not be loaded, so that a picture with another address gets its own try
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const src = toSafeWebHref(imageUrl)
  const box = SIZES[size]

  if (src && failedSrc !== src) {
    return (
      <img
        src={src}
        alt={C.AGENT_PHOTO_ALT(name)}
        referrerPolicy="no-referrer"
        className={`${box} shrink-0 rounded-full object-cover`}
        onError={() => setFailedSrc(src)}
      />
    )
  }

  return (
    <div
      aria-hidden="true"
      className={`${box} flex shrink-0 items-center justify-center rounded-full bg-blue-100 font-semibold text-blue-700`}
    >
      {agentInitials(name)}
    </div>
  )
}
