import axe from "axe-core"

// jsdom has no layout engine, so the rules that need real pixels cannot run (colour contrast, for one). Those, and the
// look of every width, are covered by the manual checklist in docs/responsive-accessibility-checklist.md.
// The rules below are off for every check:
//   region, landmark-one-main, page-has-heading-one: a page or a part is rendered here without the shell (header
//   and main) that App puts around it
const RULES_OFF = ["color-contrast", "region", "landmark-one-main", "page-has-heading-one"]

interface CheckOptions {
  // More rules to leave out of one check, each one with the reason in the test that asks
  skip?: string[]
}

const FIELDS = "input:not([type=hidden]):not([type=submit]):not([type=button]):not([type=reset]):not([type=image]), textarea, select"

// axe accepts a placeholder as the name of a field, but a placeholder goes away as soon as the reader types and is
// often too faint to read. The project asks for a label (or an aria-label) on every field, so that is checked as well.
function fieldsWithoutLabel(container: HTMLElement): string[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FIELDS))
    // Hidden from a screen reader on purpose, like the copy of a checkbox that Radix keeps for forms
    .filter((field) => field.closest('[aria-hidden="true"]') === null)
    .filter((field) => {
      const labelled = field.getAttribute("aria-labelledby")?.trim()
      const named = field.getAttribute("aria-label")?.trim()
      const labels = "labels" in field ? Array.from((field as HTMLInputElement).labels ?? []) : []

      return !labelled && !named && !labels.some((label) => (label.textContent ?? "").trim() !== "")
    })
    .map((field) => `    ${field.outerHTML.slice(0, 160)}`)
}

// What is wrong, in words, for the part of the page that is given; an empty list when nothing is
export async function a11yViolations(container: HTMLElement, { skip = [] }: CheckOptions = {}): Promise<string[]> {
  const rules = Object.fromEntries([...RULES_OFF, ...skip].map((id) => [id, { enabled: false }]))
  const result = await axe.run(container, { rules })

  const found = result.violations.map((violation) => {
    const nodes = violation.nodes.map((node) => `    ${node.html}`).join("\n")

    return `${violation.id} (${violation.impact}): ${violation.help}\n${nodes}`
  })

  const unlabelled = fieldsWithoutLabel(container)
  if (unlabelled.length > 0) {
    found.push(`field-label (serious): a field needs a label or an aria-label, a placeholder is not one\n${unlabelled.join("\n")}`)
  }

  return found
}

// Radix (the checkbox, for one) measures its element with ResizeObserver, and axe asks a canvas about images; jsdom has
// neither
if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
}

HTMLCanvasElement.prototype.getContext = () => null
