import { describe, it, expect, jest, beforeEach } from "@jest/globals"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import AreaEditor from "@/components/agentProfile/areaEditor"
import { agentProfileEditConstants as E } from "@/common/constants"

const onChange = jest.fn<(areas: string[]) => void>()

beforeEach(() => {
  onChange.mockReset()
})

function show(areas: string[] = ["Toowong", "4101"], error?: string) {
  return render(<AreaEditor areas={areas} onChange={onChange} error={error} />)
}

const box = () => screen.getByRole("textbox", { name: E.AREA_INPUT_LABEL })
const addButton = () => screen.getByRole("button", { name: E.AREA_ADD })

describe("AreaEditor", () => {
  it("lists the areas that there are", () => {
    show()

    const list = screen.getByRole("list", { name: E.AREAS_LIST_LABEL })

    expect(list).toHaveTextContent("Toowong")
    expect(list).toHaveTextContent("4101")
  })

  it("has no list when there are no areas", () => {
    show([])

    expect(screen.queryByRole("list", { name: E.AREAS_LIST_LABEL })).not.toBeInTheDocument()
  })

  it("adds the area that was typed at the end of the list, and empties the box", async () => {
    show()

    await userEvent.type(box(), "West End")
    await userEvent.click(addButton())

    expect(onChange).toHaveBeenCalledWith(["Toowong", "4101", "West End"])
    expect(box()).toHaveValue("")
  })

  it("adds the area when the Enter key is pressed, and does not send the form that it is in", async () => {
    const submit = jest.fn<() => void>()
    render(
      <form
        onSubmit={(event) => {
          event.preventDefault()
          submit()
        }}
      >
        <AreaEditor areas={["Toowong"]} onChange={onChange} />
      </form>,
    )

    await userEvent.type(box(), "4101{enter}")

    expect(onChange).toHaveBeenCalledWith(["Toowong", "4101"])
    expect(submit).not.toHaveBeenCalled()
  })

  it("says what an area must be when the text is neither a suburb nor a postcode, and changes nothing", async () => {
    show()

    await userEvent.type(box(), "w")
    await userEvent.click(addButton())

    expect(screen.getByRole("alert")).toHaveTextContent(E.AREA_INVALID)
    expect(onChange).not.toHaveBeenCalled()
  })

  it("says so when the area is already in the list, whatever the capitals, and changes nothing", async () => {
    show()

    await userEvent.type(box(), "TOOWONG")
    await userEvent.click(addButton())

    expect(screen.getByRole("alert")).toHaveTextContent(E.AREA_DUPLICATE)
    expect(onChange).not.toHaveBeenCalled()
  })

  it("says so when the list is full, and changes nothing", async () => {
    show(Array.from({ length: E.AREAS_MAX }, (_unused, index) => `Area ${index}`))

    await userEvent.type(box(), "Toowong")
    await userEvent.click(addButton())

    expect(screen.getByRole("alert")).toHaveTextContent(E.AREAS_FULL)
    expect(onChange).not.toHaveBeenCalled()
  })

  it("takes the message away when the reader types again", async () => {
    show()

    await userEvent.type(box(), "w")
    await userEvent.click(addButton())
    await userEvent.type(box(), "x")

    expect(screen.queryByRole("alert")).not.toBeInTheDocument()
  })

  it("takes an area out of the list when its button is pressed", async () => {
    show()

    await userEvent.click(screen.getByRole("button", { name: E.AREA_REMOVE("4101") }))

    expect(onChange).toHaveBeenCalledWith(["Toowong"])
  })

  it("shows what the page or the server says is wrong with the list, and marks the box", () => {
    show(["Toowong"], "Too many areas")

    expect(screen.getByRole("alert")).toHaveTextContent("Too many areas")
    expect(box()).toHaveAttribute("aria-invalid", "true")
  })
})

describe("AreaEditor inside a form", () => {
  function showInForm(submit: () => void) {
    return render(
      <form
        onSubmit={(event) => {
          event.preventDefault()
          submit()
        }}
      >
        <AreaEditor areas={["Toowong"]} onChange={onChange} />
      </form>,
    )
  }

  it("does not send the form that it is in when the Add button is pressed", async () => {
    const submit = jest.fn<() => void>()
    showInForm(submit)

    await userEvent.type(box(), "4101")
    await userEvent.click(addButton())

    expect(onChange).toHaveBeenCalledWith(["Toowong", "4101"])
    expect(submit).not.toHaveBeenCalled()
  })

  it("does not send the form that it is in when an area is taken away", async () => {
    const submit = jest.fn<() => void>()
    showInForm(submit)

    await userEvent.click(screen.getByRole("button", { name: E.AREA_REMOVE("Toowong") }))

    expect(onChange).toHaveBeenCalledWith([])
    expect(submit).not.toHaveBeenCalled()
  })
})
