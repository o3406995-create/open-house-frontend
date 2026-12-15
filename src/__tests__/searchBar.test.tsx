import { describe, it, expect, jest, beforeEach, afterEach } from "@jest/globals"
import { act, fireEvent, render, screen } from "@testing-library/react"
import SearchBar, { type SearchBarValues } from "@/components/search/searchBar"
import type { AddressSuggestion, GeocodeResult } from "@/services/addressService"
import { searchPageConstants as C } from "@/common/constants"

// Google is replaced with fakes (the suggestions and the place of a suggestion), so what is checked is when the search starts, what
// it is given and what the bar shows. The fakes are only read when they are called, so the factory below can be hoisted.
const mockSuggest = jest.fn<(input: string) => Promise<AddressSuggestion[]>>()
const mockPlace = jest.fn<(placeId: string, fallback: string) => Promise<GeocodeResult>>()
const mockFreeText = jest.fn<(address: string) => Promise<GeocodeResult>>()

jest.mock("@/services/addressService", () => ({
  fetchAddressSuggestions: (input: string) => mockSuggest(input),
  geocodeSelectedPlace: (placeId: string, fallback: string) => mockPlace(placeId, fallback),
  geocodeFreeTextAddress: (address: string) => mockFreeText(address),
}))

const BRISBANE: AddressSuggestion = { placeId: "id-brisbane", description: "Brisbane QLD, Australia" }
const PLACE = { latitude: -27.47, longitude: 153.02 }
const TYPED = { latitude: -33.86, longitude: 151.2 }

const onSearch = jest.fn<(values: SearchBarValues) => void>()

const show = (isLoading = false) => render(<SearchBar onSearch={onSearch} isLoading={isLoading} />)
const box = () => screen.getByPlaceholderText(C.ADDRESS_PLACEHOLDER)

// Types, lets the debounce pass and the answer arrive
async function type(text: string) {
  fireEvent.change(box(), { target: { value: text } })
  await act(async () => {
    jest.advanceTimersByTime(C.SEARCH_DEBOUNCE_MS)
  })
}

const settle = () =>
  act(async () => {
    await Promise.resolve()
  })

beforeEach(() => {
  jest.useFakeTimers()
  onSearch.mockReset()
  mockSuggest.mockReset()
  mockSuggest.mockResolvedValue([BRISBANE])
  mockPlace.mockReset()
  mockPlace.mockResolvedValue(PLACE)
  mockFreeText.mockReset()
  mockFreeText.mockResolvedValue(TYPED)
})

afterEach(() => {
  jest.useRealTimers()
})

describe("SearchBar: choosing a suggestion", () => {
  it("starts the search at once, for the chosen place, with the radius and the dates that are set", async () => {
    show()
    await type("Brisbane")

    fireEvent.click(screen.getByRole("button", { name: BRISBANE.description }))
    await settle()

    expect(mockPlace).toHaveBeenCalledWith(BRISBANE.placeId, BRISBANE.description)
    expect(mockFreeText).not.toHaveBeenCalled()
    expect(onSearch).toHaveBeenCalledTimes(1)
    expect(onSearch).toHaveBeenCalledWith({
      address: BRISBANE.description,
      ...PLACE,
      radiusMeters: C.DEFAULT_RADIUS_METERS,
      dateRange: C.DEFAULT_DATE_RANGE,
    })
  })

  it("puts the chosen address in the box and does not open the list again", async () => {
    show()
    await type("Brisbane")

    fireEvent.click(screen.getByRole("button", { name: BRISBANE.description }))
    await settle()
    await act(async () => {
      jest.advanceTimersByTime(C.SEARCH_DEBOUNCE_MS * 3)
    })

    expect(box()).toHaveValue(BRISBANE.description)
    expect(screen.queryByRole("button", { name: BRISBANE.description })).not.toBeInTheDocument()
  })

  it("only fills the box, and does not search, while a search is running", async () => {
    show(true)
    await type("Brisbane")

    fireEvent.click(screen.getByRole("button", { name: BRISBANE.description }))
    await settle()

    expect(box()).toHaveValue(BRISBANE.description)
    expect(onSearch).not.toHaveBeenCalled()
  })

  it("searches a chosen address whatever characters its name has: it is a place that Google knows", async () => {
    const UNIT: AddressSuggestion = { placeId: "id-unit", description: "Unit 5–7, Café Street, Brisbane QLD, Australia" }
    mockSuggest.mockResolvedValue([UNIT])
    show()
    await type("Unit")

    fireEvent.click(screen.getByRole("button", { name: UNIT.description }))
    await settle()

    expect(screen.queryByText(C.SEARCH_ERROR_INVALID)).not.toBeInTheDocument()
    expect(mockPlace).toHaveBeenCalledWith(UNIT.placeId, UNIT.description)
    expect(onSearch).toHaveBeenCalledWith(expect.objectContaining({ address: UNIT.description, ...PLACE }))
  })

  it("still checks what was typed: text with other characters shows the message and does not search", async () => {
    show()
    fireEvent.change(box(), { target: { value: "Café Street 日本" } })

    fireEvent.click(screen.getByRole("button", { name: C.SEARCH_BUTTON }))
    await settle()

    expect(screen.getByText(C.SEARCH_ERROR_INVALID)).toBeInTheDocument()
    expect(onSearch).not.toHaveBeenCalled()
  })

  it("clears an earlier message when the chosen address is valid", async () => {
    show()
    fireEvent.change(box(), { target: { value: "日本" } })
    fireEvent.click(screen.getByRole("button", { name: C.SEARCH_BUTTON }))
    await settle()
    expect(screen.getByText(C.SEARCH_ERROR_INVALID)).toBeInTheDocument()

    await type("Brisbane")
    fireEvent.click(screen.getByRole("button", { name: BRISBANE.description }))
    await settle()

    expect(screen.queryByText(C.SEARCH_ERROR_INVALID)).not.toBeInTheDocument()
  })
})

describe("SearchBar: the Search button", () => {
  it("searches the chosen place when the button is used after a choice", async () => {
    show()
    await type("Brisbane")
    fireEvent.click(screen.getByRole("button", { name: BRISBANE.description }))
    await settle()
    onSearch.mockClear()

    fireEvent.click(screen.getByRole("button", { name: C.SEARCH_BUTTON }))
    await settle()

    expect(mockPlace).toHaveBeenLastCalledWith(BRISBANE.placeId, BRISBANE.description)
    expect(onSearch).toHaveBeenCalledWith(expect.objectContaining({ address: BRISBANE.description, ...PLACE }))
  })

  it("searches typed text without a place, as before", async () => {
    mockSuggest.mockResolvedValue([])
    show()
    fireEvent.change(box(), { target: { value: "4000" } })

    fireEvent.click(screen.getByRole("button", { name: C.SEARCH_BUTTON }))
    await settle()

    expect(mockFreeText).toHaveBeenCalledWith("4000")
    expect(mockPlace).not.toHaveBeenCalled()
    expect(onSearch).toHaveBeenCalledWith(expect.objectContaining({ address: "4000", ...TYPED }))
  })

  it("shows the message for a text that is not an address, and does not search", async () => {
    show()
    fireEvent.change(box(), { target: { value: "ab" } })

    fireEvent.click(screen.getByRole("button", { name: C.SEARCH_BUTTON }))
    await settle()

    expect(screen.getByText(C.SEARCH_ERROR_INVALID)).toBeInTheDocument()
    expect(onSearch).not.toHaveBeenCalled()
  })
})
