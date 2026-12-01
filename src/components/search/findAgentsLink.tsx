import { Link } from "react-router-dom"
import { Users } from "lucide-react"
import { searchPageConstants as C } from "@/common/constants"

interface FindAgentsLinkProps {
  href: string
}

// "Find Agents in This Area": a link, so that it can be followed with the keyboard and opened in a new tab
export default function FindAgentsLink({ href }: FindAgentsLinkProps) {
  return (
    <Link
      to={href}
      className="absolute bottom-8 right-4 flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-medium text-white shadow hover:bg-blue-700"
    >
      <Users className="h-3.5 w-3.5" aria-hidden="true" />
      {C.FIND_AGENTS_BUTTON}
    </Link>
  )
}
