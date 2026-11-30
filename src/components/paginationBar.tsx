import { ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"

interface PaginationBarProps {
  // The name of the navigation for a screen reader
  label: string
  // Where the list is, in words: "1-10 of 25"
  status: string
  page: number
  totalPages: number
  // True while another page is loading: both buttons wait
  busy: boolean
  onPageChange: (page: number) => void
  previousLabel: string
  nextLabel: string
}

// The line under a list that is paged: where it is, and the way to the page before and the page after. Whether
// to show it at all (for one page there is nothing to turn) is for the page to say.
export default function PaginationBar({
  label,
  status,
  page,
  totalPages,
  busy,
  onPageChange,
  previousLabel,
  nextLabel,
}: PaginationBarProps) {
  return (
    <nav aria-label={label} className="mt-4 flex items-center justify-between gap-3 text-sm text-slate-600">
      <p aria-live="polite">{status}</p>
      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={page <= 1 || busy}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          {previousLabel}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={page >= totalPages || busy}
          onClick={() => onPageChange(page + 1)}
        >
          {nextLabel}
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </nav>
  )
}
