import { useState } from "react"
import { X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { addArea, removeArea } from "@/utils/agentProfileForm"
import { agentProfileEditConstants as E } from "@/common/constants"

interface AreaEditorProps {
  areas: string[]
  onChange: (areas: string[]) => void
  // What the page or the server says is wrong with the list
  error?: string | undefined
}

// The list of areas that an agent works in, as tags that can be added and taken away. It is not a form of its own: it
// sits inside the form of the profile, so the button does not submit and the Enter key only adds the area.
export default function AreaEditor({ areas, onChange, error }: AreaEditorProps) {
  const [text, setText] = useState("")
  const [message, setMessage] = useState<string | null>(null)
  const shown = message ?? error ?? null

  const handleAdd = () => {
    const result = addArea(areas, text)
    setMessage(result.error)

    if (result.error === null) {
      onChange(result.list)
      setText("")
    }
  }

  return (
    <div>
      <div className="flex gap-2">
        <Input
          value={text}
          onChange={(event) => {
            setText(event.target.value)
            setMessage(null)
          }}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return
            event.preventDefault()
            handleAdd()
          }}
          aria-label={E.AREA_INPUT_LABEL}
          aria-invalid={shown !== null}
        />
        <Button type="button" variant="outline" onClick={handleAdd}>
          {E.AREA_ADD}
        </Button>
      </div>
      {shown && (
        <p role="alert" className="mt-1 text-sm text-red-600">
          {shown}
        </p>
      )}
      {areas.length > 0 && (
        <ul aria-label={E.AREAS_LIST_LABEL} className="mt-3 flex flex-wrap gap-2">
          {areas.map((area) => (
            <li
              key={area}
              className="flex items-center gap-1 rounded-full bg-slate-100 py-1 pl-3 pr-1 text-sm text-slate-700"
            >
              {area}
              <button
                type="button"
                aria-label={E.AREA_REMOVE(area)}
                onClick={() => onChange(removeArea(areas, area))}
                className="rounded-full p-1 hover:bg-slate-200"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
