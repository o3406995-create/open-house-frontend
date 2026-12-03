import { useState, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { adminConstants as A } from "@/common/constants"

export interface Filters {
  q: string
  role: string
  status: string
}

interface AccountFiltersProps {
  // What is applied now: the search that the list was asked with, the kind and the status
  value: Filters
  onChange: (next: Filters) => void
}

const SELECT_CLASS =
  "h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"

// The search and the two filters of the list of accounts. The search is applied when it is sent (the button or Enter); a
// filter is applied when it is chosen, and takes the search that was typed with it. The page that holds this gives it a key
// that follows the search of the address, so that a search that comes from a link is what the box shows.
export default function AccountFilters({ value, onChange }: AccountFiltersProps) {
  const [text, setText] = useState(value.q)
  const active = value.q !== "" || value.role !== "" || value.status !== ""

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    onChange({ ...value, q: text.trim() })
  }

  const handleClear = () => {
    setText("")
    onChange({ q: "", role: "", status: "" })
  }

  return (
    <form onSubmit={handleSubmit} role="search" className="flex flex-wrap items-end gap-3">
      <div className="min-w-56 flex-1">
        <Label htmlFor="admin-search">{A.SEARCH_LABEL}</Label>
        <Input
          id="admin-search"
          value={text}
          maxLength={A.SEARCH_MAX_LENGTH}
          placeholder={A.SEARCH_PLACEHOLDER}
          onChange={(event) => setText(event.target.value)}
          className="mt-1.5"
        />
      </div>

      <div className="w-40">
        <Label htmlFor="admin-role">{A.ROLE_FILTER_LABEL}</Label>
        <select
          id="admin-role"
          value={value.role}
          onChange={(event) => onChange({ q: text.trim(), role: event.target.value, status: value.status })}
          className={`mt-1.5 ${SELECT_CLASS}`}
        >
          {A.ROLE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <div className="w-40">
        <Label htmlFor="admin-status">{A.STATUS_FILTER_LABEL}</Label>
        <select
          id="admin-status"
          value={value.status}
          onChange={(event) => onChange({ q: text.trim(), role: value.role, status: event.target.value })}
          className={`mt-1.5 ${SELECT_CLASS}`}
        >
          {A.STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
        {A.SEARCH_BUTTON}
      </Button>
      {active && (
        <Button type="button" variant="outline" onClick={handleClear}>
          {A.SEARCH_CLEAR}
        </Button>
      )}
    </form>
  )
}
