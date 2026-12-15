import { describe, it, expect, jest, beforeEach, afterEach } from "@jest/globals"
import { act, fireEvent, render, screen } from "@testing-library/react"
import { useState } from "react"
import AddressAutocomplete from "@/components/search/addressAutocomplete"
import type { AddressSuggestion } from "@/services/addressService"
import { searchPageConstants as C } from "@/common/constants"

// Google is replaced with a fake that answers for the text it is asked about, so what is checked is when the list opens, what is
// asked and what is done with the answers. The fake is only read when the timer fires, so the factory below can be hoisted.
const mockFetch = jest.fn<(input: string) => Promise<AddressSuggestion[]>>()

jest.mock("@/services/addressService", () => ({
  fetchAddressSuggestions: (input: string) => mockFetch(input),
}))

const BRISBANE: AddressSuggestion = { placeId: "id-brisbane", description: "Brisbane QLD, Australia" }
const AIRPORT: AddressSuggestion = { placeId: "id-airport", description: "Brisbane Airport QLD, Australia" }

const onSelect = jest.fn<(suggestion: AddressSuggestion) => void>()

// The box is controlled by its parent, as the search bar does it
function Box() {
  const [value, setValue] = useState("")
  return <AddressAutocomplete value={value} onChange={setValue} onSelectSuggestion={onSelect} />
}

const box = () => screen.getByPlaceholderText(C.ADDRESS_PLACEHOLDER)
const choices = () => screen.queryAllByRole("button")

// Types, then lets the debounce pass and the answer arrive
async function type(text: string) {
  fireEvent.change(box(), { target: { value: text } })
  await act(async () => {
    jest.advanceTimersByTime(C.SEARCH_DEBOUNCE_MS)
  })
}

const wait = (ms: number) =>
  act(async () => {
    jest.advanceTimersByTime(ms)
  })

beforeEach(() => {
  jest.useFakeTimers()
  onSelect.mockReset()
  mockFetch.mockReset()
  mockFetch.mockImplementation(async (input) => (input === "Brisbane QLD, Australia" ? [BRISBANE, AIRPORT] : [BRISBANE]))
})

afterEach(() => {
  jest.useRealTimers()
})

describe("AddressAutocomplete: the list of suggestions", () => {
  it("opens with the suggestions for what was typed, after the debounce", async () => {
    render(<Box />)

    await type("Brisbane")

    expect(choices().map((button) => button.textContent)).toEqual([BRISBANE.description])
    expect(mockFetch).toHaveBeenCalledWith("Brisbane")
  })

  it("asks nothing for a text that is too short", async () => {
    render(<Box />)

    await type("Br")

    expect(mockFetch).not.toHaveBeenCalled()
    expect(choices()).toHaveLength(0)
  })

  it("puts the chosen address in the box, closes the list and says which one was chosen", async () => {
    render(<Box />)
    await type("Brisbane")

    fireEvent.click(screen.getByRole("button", { name: BRISBANE.description }))

    expect(box()).toHaveValue(BRISBANE.description)
    expect(choices()).toHaveLength(0)
    expect(onSelect).toHaveBeenCalledWith(BRISBANE)
  })

  it("does not open the list again, and asks nothing more, after an address was chosen", async () => {
    render(<Box />)
    await type("Brisbane")
    fireEvent.click(screen.getByRole("button", { name: BRISBANE.description }))
    mockFetch.mockClear()

    await wait(C.SEARCH_DEBOUNCE_MS * 3)

    expect(choices()).toHaveLength(0)
    expect(mockFetch).not.toHaveBeenCalled()
  })

  it("does not show the old list when the box gets the focus again after a choice", async () => {
    render(<Box />)
    await type("Brisbane")
    fireEvent.click(screen.getByRole("button", { name: BRISBANE.description }))

    fireEvent.focus(box())
    await wait(C.SEARCH_DEBOUNCE_MS)

    expect(choices()).toHaveLength(0)
  })

  it("asks again, and opens the list, when the chosen text is changed", async () => {
    render(<Box />)
    await type("Brisbane")
    fireEvent.click(screen.getByRole("button", { name: BRISBANE.description }))

    await type("Brisbane Airport")

    expect(mockFetch).toHaveBeenLastCalledWith("Brisbane Airport")
    expect(choices()).toHaveLength(1)
  })

  it("asks again when the text is typed back to the address that was chosen", async () => {
    render(<Box />)
    await type("Brisbane")
    fireEvent.click(screen.getByRole("button", { name: BRISBANE.description }))
    await type("Brisbane QLD")
    mockFetch.mockClear()

    await type(BRISBANE.description)

    expect(mockFetch).toHaveBeenCalledWith(BRISBANE.description)
    expect(choices().length).toBeGreaterThan(0)
  })

  it("drops an answer for a text that is no longer in the box", async () => {
    let answer: (list: AddressSuggestion[]) => void = () => undefined
    mockFetch.mockImplementationOnce(() => new Promise((resolve) => (answer = resolve)))
    render(<Box />)
    await type("Brisbane")
    // The first answer is still on its way when the text changes
    fireEvent.change(box(), { target: { value: "Brisbane QLD, Australia" } })
    await act(async () => {
      answer([AIRPORT])
    })

    expect(choices()).toHaveLength(0)
  })
})
