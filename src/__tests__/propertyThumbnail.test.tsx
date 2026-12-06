import { describe, it, expect } from "@jest/globals"
import { fireEvent, render } from "@testing-library/react"
import PropertyThumbnail from "@/components/property/propertyThumbnail"

const FIRST = "https://example.com/a.jpg"
const SECOND = "https://example.com/b.jpg"

// The grey box has an icon (an svg) and no picture
const imageOf = (container: HTMLElement) => container.querySelector("img")
const boxOf = (container: HTMLElement) => container.querySelector("svg")

describe("PropertyThumbnail", () => {
  it("shows the picture when there is an address", () => {
    const { container } = render(<PropertyThumbnail src={FIRST} />)

    expect(imageOf(container)).toHaveAttribute("src", FIRST)
    expect(boxOf(container)).toBeNull()
  })

  it("shows the grey box, and no picture, when there is no address", () => {
    const { container } = render(<PropertyThumbnail src={null} />)

    expect(imageOf(container)).toBeNull()
    expect(boxOf(container)).not.toBeNull()
  })

  it("falls back to the grey box when the picture cannot be loaded", () => {
    const { container } = render(<PropertyThumbnail src={FIRST} />)

    fireEvent.error(imageOf(container) as HTMLImageElement)

    expect(imageOf(container)).toBeNull()
    expect(boxOf(container)).not.toBeNull()
  })

  it("tries a picture with another address after one has failed, and not the same one again", () => {
    const { container, rerender } = render(<PropertyThumbnail src={FIRST} />)
    fireEvent.error(imageOf(container) as HTMLImageElement)

    rerender(<PropertyThumbnail src={FIRST} />)
    expect(imageOf(container)).toBeNull()

    rerender(<PropertyThumbnail src={SECOND} />)
    expect(imageOf(container)).toHaveAttribute("src", SECOND)
  })
})
