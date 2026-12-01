import { agentDirectoryConstants as C } from "@/common/constants"

// The text of an area as the server reads it: no space at the ends, runs of white space as one space
function normalize(value: string): string {
  return value.trim().replace(/\s+/g, " ")
}

// The area to ask the server for, or null when the text is neither a suburb nor a postcode. The rules are the ones
// of the server (four digits are a postcode; other runs of digits are nothing; a suburb has at least two letters),
// so that a text that the server would refuse is stopped here with a message.
export function parseArea(value: string): string | null {
  const text = normalize(value)

  if (text.length > C.AREA_MAX_LENGTH) return null
  if (C.POSTCODE_PATTERN.test(text)) return text
  if (C.DIGITS_PATTERN.test(text)) return null
  if (text.length < C.AREA_MIN_LENGTH) return null

  return text
}

// An id taken from the address: a positive whole number that fits the column, or null
function parseId(value: string | null): number | null {
  if (value === null || !C.ID_PATTERN.test(value)) return null

  const id = Number(value)
  return id <= C.ID_MAX ? id : null
}

export interface DirectoryParams {
  area: string | null
  agencyId: number | null
}

// What the address of the page says: the area (null when it is missing or not valid) and the agency (null when it is
// missing or not valid)
export function readDirectoryParams(params: URLSearchParams): DirectoryParams {
  const rawArea = params.get(C.AREA_PARAM)

  return {
    area: rawArea === null ? null : parseArea(rawArea),
    agencyId: parseId(params.get(C.AGENCY_PARAM)),
  }
}

// The query of the address for an area and, when there is one, an agency
export function toDirectoryParams(area: string, agencyId: number | null = null): Record<string, string> {
  const params: Record<string, string> = { [C.AREA_PARAM]: area }

  if (agencyId !== null) params[C.AGENCY_PARAM] = String(agencyId)

  return params
}

// A link to the page for an area and, when there is one, an agency
export function directoryHref(area: string, agencyId: number | null = null): string {
  return `${C.LIST_ROUTE}?${new URLSearchParams(toDirectoryParams(area, agencyId)).toString()}`
}

interface HasPostcode {
  postcode: string
}

// The postcodes of the results (only those of four digits), with how many properties each one has
function countPostcodes(properties: HasPostcode[]): Map<string, number> {
  const counts = new Map<string, number>()

  for (const property of properties) {
    const code = property.postcode.trim()
    if (!C.POSTCODE_PATTERN.test(code)) continue

    counts.set(code, (counts.get(code) ?? 0) + 1)
  }

  return counts
}

// The postcode that most results have; the smaller one when two have as many. Null when there are none.
function mostCommon(counts: Map<string, number>): string | null {
  let best: string | null = null
  let bestCount = 0

  for (const [code, count] of counts) {
    if (count > bestCount || (count === bestCount && best !== null && code < best)) {
      best = code
      bestCount = count
    }
  }

  return best
}

// The last run of exactly four digits in a text: an address ends with its postcode, and a street number comes first
function lastPostcodeIn(text: string): string | null {
  const found = text.match(C.POSTCODE_IN_TEXT_PATTERN)

  return found && found.length > 0 ? (found[found.length - 1] ?? null) : null
}

// The area of a search of properties: the postcode that was typed, unless there are results and it is not among them
// (then it was most likely a street number), in which case the postcode that most results have. Null when neither is
// there.
export function areaFromSearch(address: string, properties: HasPostcode[]): string | null {
  const counts = countPostcodes(properties)
  const typed = lastPostcodeIn(address)

  if (typed !== null && (counts.size === 0 || counts.has(typed))) return typed

  return mostCommon(counts)
}

// Where "Find Agents in This Area" goes: the list for the area of the search, or the list with no area
export function agentsLinkFor(address: string, properties: HasPostcode[]): string {
  const area = areaFromSearch(address, properties)

  return area === null ? C.LIST_ROUTE : directoryHref(area)
}

// A link to a web page that the data gave, or null when it is not one: only http: and https: addresses are links, read
// by the URL parser of the platform. Anything else (javascript:, data:) is data from outside, not a link.
export function toSafeWebHref(value: string | null): string | null {
  if (value === null) return null

  const trimmed = value.trim()

  try {
    return C.WEB_PROTOCOLS.includes(new URL(trimmed).protocol) ? trimmed : null
  } catch {
    return null
  }
}

// The letters of the first words of a name, for the round picture that stands in for a photo
export function agentInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, C.INITIALS_MAX)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("")
}
