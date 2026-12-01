import { useState, type FormEvent } from "react"
import { Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { parseArea } from "@/utils/agentDirectory"
import { agentDirectoryConstants as C } from "@/common/constants"

interface AreaSearchFormProps {
  initialValue: string
  // The address of the page had an area that is not valid
  initiallyInvalid: boolean
  // Called with an area that is valid: the page puts it in its address
  onSearch: (area: string) => void
}

export default function AreaSearchForm({ initialValue, initiallyInvalid, onSearch }: AreaSearchFormProps) {
  const [value, setValue] = useState(initialValue)
  const [invalid, setInvalid] = useState(initiallyInvalid)

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    const area = parseArea(value)

    if (area === null) {
      setInvalid(true)
      return
    }

    setInvalid(false)
    onSearch(area)
  }

  return (
    <form role="search" onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row sm:items-start">
      <div className="relative flex-1">
        <Search
          className="absolute left-3 top-2.5 h-4 w-4 text-slate-400"
          aria-hidden="true"
        />
        <Input
          type="search"
          value={value}
          onChange={(event) => {
            setValue(event.target.value)
            setInvalid(false)
          }}
          placeholder={C.SEARCH_PLACEHOLDER}
          aria-label={C.SEARCH_LABEL}
          aria-invalid={invalid}
          className="pl-9"
        />
        {invalid && (
          <p role="alert" className="mt-1 text-sm text-red-600">
            {C.AREA_ERROR}
          </p>
        )}
      </div>
      <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
        {C.SEARCH_BUTTON}
      </Button>
    </form>
  )
}
