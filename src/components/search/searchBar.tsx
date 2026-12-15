import { useState, type FormEvent } from "react"
import { isValidAddress } from "@/utils/addressValidation"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import AddressAutocomplete from "./addressAutocomplete"
import { geocodeSelectedPlace, geocodeFreeTextAddress, type AddressSuggestion } from "@/services/addressService"
import { searchPageConstants as C } from "@/common/constants"

export interface SearchBarValues {
  address: string
  latitude: number
  longitude: number
  radiusMeters: number
  dateRange: string
}

interface SearchBarProps {
  onSearch: (values: SearchBarValues) => void
  isLoading: boolean
}

export default function SearchBar({ onSearch, isLoading }: SearchBarProps) {
  const [address, setAddress] = useState("")
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null)
  const [radiusMeters, setRadiusMeters] = useState(C.DEFAULT_RADIUS_METERS)
  const [dateRange, setDateRange] = useState(C.DEFAULT_DATE_RANGE)
  const [validationError, setValidationError] = useState("")

  const handleAddressChange = (value: string) => {
    setAddress(value)
    setSelectedPlaceId(null)
  }

  // The search itself, for the text of the box and the place that was chosen from the suggestions (null when it was typed)
  const search = async (text: string, placeId: string | null) => {
    const trimmed = text.trim()

    // Only typed text is checked. A place that was chosen from the suggestions is a place that Google knows, whatever characters
    // its name has (an en dash in 5–7, an accent), and the box was filled by the choice: the user could not correct it.
    if (placeId === null && !isValidAddress(trimmed)) {
      setValidationError(C.SEARCH_ERROR_INVALID)
      return
    }

    setValidationError("")

    const { latitude, longitude } = placeId
      ? await geocodeSelectedPlace(placeId, trimmed)
      : await geocodeFreeTextAddress(trimmed)

    onSearch({ address: trimmed, latitude, longitude, radiusMeters, dateRange })
  }

  // Choosing a suggestion is the answer to "which place": the search starts at once, with the radius and the dates that are set.
  // The box does not hold the chosen text yet when this runs, so the text comes from the suggestion. While a search is running
  // the choice only fills the box, like the Search button that is disabled then.
  const handleSelectSuggestion = (suggestion: AddressSuggestion) => {
    setSelectedPlaceId(suggestion.placeId)
    if (!isLoading) void search(suggestion.description, suggestion.placeId)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()

    await search(address, selectedPlaceId)
  }

  return (
    <div>
      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-2 rounded-2xl bg-white p-2 shadow-lg sm:flex-row sm:items-center"
      >
        <AddressAutocomplete
          value={address}
          onChange={handleAddressChange}
          onSelectSuggestion={handleSelectSuggestion}
        />

        <Select value={String(radiusMeters)} onValueChange={(v) => setRadiusMeters(Number(v))}>
          <SelectTrigger className="w-full border-0 shadow-none sm:w-[140px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="1000">{C.RADIUS_1KM}</SelectItem>
            <SelectItem value="2000">{C.RADIUS_2KM}</SelectItem>
            <SelectItem value="5000">{C.RADIUS_5KM}</SelectItem>
            <SelectItem value="10000">{C.RADIUS_10KM}</SelectItem>
          </SelectContent>
        </Select>

        <Select value={dateRange} onValueChange={setDateRange}>
          <SelectTrigger className="w-full border-0 shadow-none sm:w-[140px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={C.DEFAULT_DATE_RANGE}>{C.DATE_ANY}</SelectItem>
            <SelectItem value="today">{C.DATE_TODAY}</SelectItem>
            <SelectItem value="weekend">{C.DATE_WEEKEND}</SelectItem>
            <SelectItem value="week">{C.DATE_WEEK}</SelectItem>
          </SelectContent>
        </Select>

        <Button
          type="submit"
          style={{ width: `${C.SEARCH_BUTTON_WIDTH_PX}px` }}
          className="shrink-0 bg-blue-600 hover:bg-blue-700"
          disabled={isLoading}
        >
          {isLoading ? C.SEARCHING : C.SEARCH_BUTTON}
        </Button>
      </form>

      {validationError && (
        <p className="mt-2 px-2 text-sm text-red-600">{validationError}</p>
      )}
    </div>
  )
}