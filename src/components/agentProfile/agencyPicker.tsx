import { useState, type ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import ListSkeleton from "@/components/listSkeleton"
import { useGetAgenciesQuery } from "@/store/agentDirectoryApi"
import type { AgencyListItemDTO } from "@/store/agentDirectoryRequests"
import type { OwnAgencyDTO } from "@/store/agentProfileRequests"
import { parseArea } from "@/utils/agentDirectory"
import { EMPTY_AGENCY, KEEP_AGENCY, type AgencyChange, type NewAgencyForm } from "@/utils/agentProfileForm"
import { agentProfileEditConstants as E } from "@/common/constants"

interface AgencyPickerProps {
  // The agency that the agent works at now
  current: OwnAgencyDTO
  // What the agent has chosen to do with it, and the way to change that
  change: AgencyChange
  onChange: (change: AgencyChange) => void
  // What the page or the server says is wrong with the agency
  error?: string | undefined
}

const SELECT_CLASS =
  "h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"

function placeOf(agency: { suburb: string | null; state: string | null; postcode: string | null }): string {
  return [agency.suburb, agency.state, agency.postcode].filter(Boolean).join(" ")
}

// The agency of an agent: it stays, or the agent moves to one that exists (found by the area where it is), or adds a new
// one. It is not a form of its own: it sits inside the form of the profile, so none of its buttons submits, and the
// Enter key only searches.
export default function AgencyPicker({ current, change, onChange, error }: AgencyPickerProps) {
  const [open, setOpen] = useState(false)
  const [text, setText] = useState("")
  const [searchedArea, setSearchedArea] = useState<string | null>(null)
  const [searchMessage, setSearchMessage] = useState<string | null>(null)
  const [chosenName, setChosenName] = useState("")

  const {
    data,
    error: requestError,
    isLoading,
    refetch,
  } = useGetAgenciesQuery(
    { area: searchedArea ?? "", page: 1, pageSize: E.AGENCY_PAGE_SIZE },
    { skip: searchedArea === null },
  )

  const editing = open || change.kind !== "keep"
  const newAgency = change.kind === "new" ? change.agency : null

  const handleSearch = () => {
    const area = parseArea(text)

    if (area === null) {
      setSearchMessage(E.AREA_INVALID)
      return
    }

    setSearchMessage(null)
    setSearchedArea(area)
  }

  const choose = (agency: AgencyListItemDTO) => {
    setChosenName(agency.name)
    onChange({ kind: "existing", agencyId: agency.agencyId })
  }

  const keep = () => {
    setOpen(false)
    setText("")
    setSearchedArea(null)
    setSearchMessage(null)
    setChosenName("")
    onChange(KEEP_AGENCY)
  }

  const toggleNew = () => {
    onChange(change.kind === "new" ? KEEP_AGENCY : { kind: "new", agency: EMPTY_AGENCY })
  }

  const setField = (field: keyof NewAgencyForm, value: string) => {
    if (change.kind !== "new") return
    onChange({ kind: "new", agency: { ...change.agency, [field]: value } })
  }

  if (!editing) {
    const place = placeOf(current)

    return (
      <div>
        <p className="text-sm text-slate-500">{E.AGENCY_CURRENT}</p>
        <p className="font-semibold text-slate-900">{current.name}</p>
        {place && <p className="text-sm text-slate-500">{place}</p>}
        <Button type="button" variant="outline" className="mt-3" onClick={() => setOpen(true)}>
          {E.AGENCY_CHANGE}
        </Button>
      </div>
    )
  }

  let results: ReactNode = null

  if (searchedArea !== null) {
    if (isLoading) {
      results = <ListSkeleton label={E.AGENCY_LOADING_LABEL} rows={2} />
    } else if (requestError || !data) {
      results = (
        <div role="alert" className="flex items-center gap-3 text-sm text-red-600">
          {E.AGENCY_SEARCH_ERROR}
          <Button type="button" variant="outline" size="sm" onClick={() => refetch()}>
            {E.RETRY}
          </Button>
        </div>
      )
    } else if (data.total === 0) {
      results = <p className="text-sm text-slate-600">{E.AGENCY_EMPTY}</p>
    } else {
      results = (
        <div>
          <ul
            aria-label={E.AGENCY_LIST_LABEL}
            className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white"
          >
            {data.agencies.map((agency) => {
              const selected = change.kind === "existing" && change.agencyId === agency.agencyId

              return (
                <li key={agency.agencyId} className="flex items-center justify-between gap-3 p-3">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900">{agency.name}</p>
                    <p className="truncate text-sm text-slate-500">{placeOf(agency)}</p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={selected}
                    aria-label={E.AGENCY_CHOOSE_LABEL(agency.name)}
                    onClick={() => choose(agency)}
                  >
                    {selected ? E.AGENCY_SELECTED : E.AGENCY_CHOOSE}
                  </Button>
                </li>
              )
            })}
          </ul>
          {data.total > data.agencies.length && (
            <p className="mt-2 text-sm text-slate-500">{E.AGENCY_MORE(data.agencies.length, data.total)}</p>
          )}
        </div>
      )
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-600">
        {E.AGENCY_CURRENT} <span className="font-semibold text-slate-900">{current.name}</span>
      </p>

      {newAgency ? (
        <fieldset className="space-y-3 rounded-lg border border-slate-200 p-4">
          <legend className="px-1 text-sm font-medium text-slate-900">{E.AGENCY_NEW_FORM_LABEL}</legend>
          <p className="text-sm text-slate-500">{E.AGENCY_NEW_HELP}</p>
          <div>
            <Label htmlFor="agency-name">{E.AGENCY_NAME_LABEL}</Label>
            <Input
              id="agency-name"
              value={newAgency.name}
              onChange={(event) => setField("name", event.target.value)}
              className="mt-1.5"
            />
          </div>
          <div>
            <Label htmlFor="agency-suburb">{E.AGENCY_SUBURB_LABEL}</Label>
            <Input
              id="agency-suburb"
              value={newAgency.suburb}
              onChange={(event) => setField("suburb", event.target.value)}
              className="mt-1.5"
            />
          </div>
          <div>
            <Label htmlFor="agency-state">{E.AGENCY_STATE_LABEL}</Label>
            <select
              id="agency-state"
              value={newAgency.state}
              onChange={(event) => setField("state", event.target.value)}
              className={`${SELECT_CLASS} mt-1.5`}
            >
              <option value="">{E.AGENCY_STATE_PLACEHOLDER}</option>
              {E.STATES.map((state) => (
                <option key={state} value={state}>
                  {state}
                </option>
              ))}
            </select>
          </div>
          <div>
            <Label htmlFor="agency-postcode">{E.AGENCY_POSTCODE_LABEL}</Label>
            <Input
              id="agency-postcode"
              value={newAgency.postcode}
              onChange={(event) => setField("postcode", event.target.value)}
              className="mt-1.5"
            />
          </div>
        </fieldset>
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-slate-500">{E.AGENCY_SEARCH_HELP}</p>
          <div className="flex gap-2">
            <Input
              value={text}
              onChange={(event) => {
                setText(event.target.value)
                setSearchMessage(null)
              }}
              onKeyDown={(event) => {
                if (event.key !== "Enter") return
                event.preventDefault()
                handleSearch()
              }}
              aria-label={E.AGENCY_SEARCH_LABEL}
            />
            <Button type="button" variant="outline" onClick={handleSearch}>
              {E.AGENCY_SEARCH_BUTTON}
            </Button>
          </div>
          {searchMessage && (
            <p role="alert" className="text-sm text-red-600">
              {searchMessage}
            </p>
          )}
          {results}
          {change.kind === "existing" && (
            <p className="text-sm font-medium text-slate-900">{E.AGENCY_CHOSEN(chosenName)}</p>
          )}
        </div>
      )}

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={change.kind === "new"} onChange={toggleNew} />
          {E.AGENCY_NEW_TOGGLE}
        </label>
        <Button type="button" variant="outline" size="sm" onClick={keep}>
          {E.AGENCY_KEEP}
        </Button>
      </div>
    </div>
  )
}
