import { describe, it, expect } from "@jest/globals"
import { fireEvent, render, screen } from "@testing-library/react"
import AgentAvatar from "@/components/agentDirectory/agentAvatar"
import { agentDirectoryConstants as C } from "@/common/constants"

const A = "https://example.com/a.jpg"
const B = "https://example.com/b.jpg"

const photo = (name: string) => screen.getByRole("img", { name: C.AGENT_PHOTO_ALT(name) })

describe("AgentAvatar", () => {
  it("shows the picture when its address is https", () => {
    render(<AgentAvatar name="Alex Agent" imageUrl={A} />)

    expect(photo("Alex Agent")).toHaveAttribute("src", A)
  })

  it("shows the letters of the name when there is no picture", () => {
    render(<AgentAvatar name="Alex Agent" imageUrl={null} />)

    expect(screen.queryByRole("img")).not.toBeInTheDocument()
    expect(screen.getByText("AA")).toBeInTheDocument()
  })

  it("shows the letters, and no picture, when the address is a javascript: address", () => {
    render(<AgentAvatar name="Alex Agent" imageUrl="javascript:alert(1)" />)

    expect(screen.queryByRole("img")).not.toBeInTheDocument()
    expect(screen.getByText("AA")).toBeInTheDocument()
  })

  it("shows the letters of the name when the picture cannot be loaded", () => {
    render(<AgentAvatar name="Alex Agent" imageUrl={A} />)

    fireEvent.error(photo("Alex Agent"))

    expect(screen.queryByRole("img")).not.toBeInTheDocument()
    expect(screen.getByText("AA")).toBeInTheDocument()
  })

  it("gives a picture with another address its own try after one failed", () => {
    const { rerender } = render(<AgentAvatar name="Alex Agent" imageUrl={A} />)

    fireEvent.error(photo("Alex Agent"))
    rerender(<AgentAvatar name="Blair Agent" imageUrl={B} />)

    expect(photo("Blair Agent")).toHaveAttribute("src", B)
  })

  it("keeps the letters for the address that failed, also after another one was shown", () => {
    const { rerender } = render(<AgentAvatar name="Alex Agent" imageUrl={A} />)

    fireEvent.error(photo("Alex Agent"))
    rerender(<AgentAvatar name="Blair Agent" imageUrl={B} />)
    rerender(<AgentAvatar name="Alex Agent" imageUrl={A} />)

    expect(screen.queryByRole("img")).not.toBeInTheDocument()
    expect(screen.getByText("AA")).toBeInTheDocument()
  })
})

describe("AgentAvatar: the picture request", () => {
  it("asks for the picture without telling its host which page it is on", () => {
    render(<AgentAvatar name="Alex Agent" imageUrl={A} />)

    expect(photo("Alex Agent")).toHaveAttribute("referrerpolicy", "no-referrer")
  })
})
