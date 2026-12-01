import { parseArea, toSafeWebHref } from "@/utils/agentDirectory"
import type { OwnAgentProfileDTO, UpdateProfileBody } from "@/store/agentProfileRequests"
import { agentProfileEditConstants as E } from "@/common/constants"

// Only some kinds of account have a profile to edit; the others must not ask for it
export function canEditProfile(role: string | null | undefined): boolean {
  return typeof role === "string" && E.ROLES.includes(role)
}

// What the form holds: text for every box (an empty box is an empty text), the list of areas and the switch
export interface ProfileForm {
  name: string
  phone: string
  contactEmail: string
  bio: string
  profileImage: string
  website: string
  serviceAreas: string[]
  published: boolean
}

// The fields that a message can be about; the agency has one message for all of it
export type FieldName = keyof ProfileForm | "agency"
export type FieldErrors = Partial<Record<FieldName, string>>

export interface NewAgencyForm {
  name: string
  suburb: string
  state: string
  postcode: string
}

// What the agent does with the agency: keeps it, moves to one that exists, or adds a new one
export type AgencyChange =
  | { kind: "keep" }
  | { kind: "existing"; agencyId: number }
  | { kind: "new"; agency: NewAgencyForm }

export const KEEP_AGENCY: AgencyChange = { kind: "keep" }
export const EMPTY_AGENCY: NewAgencyForm = { name: "", suburb: "", state: "", postcode: "" }

export function toProfileForm(profile: OwnAgentProfileDTO): ProfileForm {
  return {
    name: profile.name,
    phone: profile.phone ?? "",
    contactEmail: profile.contactEmail ?? "",
    bio: profile.bio ?? "",
    profileImage: profile.profileImage ?? "",
    website: profile.website ?? "",
    serviceAreas: [...profile.serviceAreas],
    published: profile.published,
  }
}

// What is left when the space at the ends is taken away; null when nothing is left
function orNull(value: string): string | null {
  const trimmed = value.trim()

  return trimmed === "" ? null : trimmed
}

function isLink(value: string): boolean {
  return value.length <= E.LINK_MAX_LENGTH && toSafeWebHref(value) !== null
}

// A message for each field that the server would refuse. A box that is empty is fine: it empties the field.
export function validateProfile(form: ProfileForm): FieldErrors {
  const errors: FieldErrors = {}

  const name = form.name.trim()
  if (name.length < 1 || name.length > E.NAME_MAX_LENGTH) errors.name = E.NAME_ERROR

  const phone = orNull(form.phone)
  if (phone !== null && !E.PHONE_PATTERN.test(phone)) errors.phone = E.PHONE_ERROR

  const email = orNull(form.contactEmail)
  if (email !== null && (email.length > E.EMAIL_MAX_LENGTH || !E.EMAIL_PATTERN.test(email))) {
    errors.contactEmail = E.EMAIL_ERROR
  }

  if (form.bio.trim().length > E.BIO_MAX_LENGTH) errors.bio = E.BIO_ERROR

  const image = orNull(form.profileImage)
  if (image !== null && !isLink(image)) errors.profileImage = E.LINK_ERROR

  const website = orNull(form.website)
  if (website !== null && !isLink(website)) errors.website = E.LINK_ERROR

  if (form.serviceAreas.length > E.AREAS_MAX || form.serviceAreas.some((area) => parseArea(area) === null)) {
    errors.serviceAreas = E.AREAS_ERROR
  }

  return errors
}

// The message about a new agency, or null when it is fine (or when the agent keeps theirs or moves to one that exists)
export function validateAgency(change: AgencyChange): string | null {
  if (change.kind !== "new") return null

  const name = change.agency.name.trim()
  const suburb = change.agency.suburb.trim()

  if (name.length < 1 || name.length > E.AGENCY_NAME_MAX_LENGTH) return E.AGENCY_NAME_ERROR
  if (suburb.length < 1 || suburb.length > E.AGENCY_SUBURB_MAX_LENGTH) return E.AGENCY_SUBURB_ERROR
  if (!E.STATES.includes(change.agency.state.trim().toUpperCase())) return E.AGENCY_STATE_ERROR
  if (!E.POSTCODE_PATTERN.test(change.agency.postcode.trim())) return E.AGENCY_POSTCODE_ERROR

  return null
}

// What is sent when the agent saves: every field, trimmed, with null for a box that is empty
export function toUpdateBody(form: ProfileForm, change: AgencyChange): UpdateProfileBody {
  return {
    name: form.name.trim(),
    phone: orNull(form.phone),
    contactEmail: orNull(form.contactEmail),
    bio: orNull(form.bio),
    profileImage: orNull(form.profileImage),
    website: orNull(form.website),
    serviceAreas: [...form.serviceAreas],
    published: form.published,
    ...(change.kind === "existing" ? { agencyId: change.agencyId } : {}),
    ...(change.kind === "new"
      ? {
          agency: {
            name: change.agency.name.trim(),
            suburb: change.agency.suburb.trim(),
            state: change.agency.state.trim().toUpperCase(),
            postcode: change.agency.postcode.trim(),
          },
        }
      : {}),
  }
}

// The list with the area that was typed added to it, or the same list and a message. The area is read the way the
// search reads it (no space at the ends, one space between words, the capitals as they were typed).
export function addArea(list: string[], text: string): { list: string[]; error: string | null } {
  const area = parseArea(text)

  if (area === null) return { list, error: E.AREA_INVALID }
  if (list.some((item) => item.toLowerCase() === area.toLowerCase())) return { list, error: E.AREA_DUPLICATE }
  if (list.length >= E.AREAS_MAX) return { list, error: E.AREAS_FULL }

  return { list: [...list, area], error: null }
}

export function removeArea(list: string[], area: string): string[] {
  return list.filter((item) => item !== area)
}

// Whether there is anything to save: a box, the list of areas, the switch or the agency is not what it was
export function hasChanges(form: ProfileForm, original: ProfileForm, change: AgencyChange): boolean {
  if (change.kind !== "keep") return true

  return (
    form.name.trim() !== original.name.trim() ||
    form.phone.trim() !== original.phone.trim() ||
    form.contactEmail.trim() !== original.contactEmail.trim() ||
    form.bio.trim() !== original.bio.trim() ||
    form.profileImage.trim() !== original.profileImage.trim() ||
    form.website.trim() !== original.website.trim() ||
    form.published !== original.published ||
    form.serviceAreas.length !== original.serviceAreas.length ||
    form.serviceAreas.some((area, index) => area !== original.serviceAreas[index])
  )
}

const FORM_FIELDS: (keyof ProfileForm)[] = [
  "name",
  "phone",
  "contactEmail",
  "bio",
  "profileImage",
  "website",
  "serviceAreas",
  "published",
]

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

// The first message of a list of messages, or null when it is not a list of texts
function firstMessage(value: unknown): string | null {
  return Array.isArray(value) && typeof value[0] === "string" ? value[0] : null
}

// What the server says is wrong, field by field: the body of a 400 is { message, errors: { field: [messages] } }. The
// agency (by id or as a new one) has one message. A field that is not on the form is left out.
export function serverFieldErrors(error: unknown): FieldErrors {
  const result: FieldErrors = {}

  if (!isRecord(error) || !isRecord(error.data) || !isRecord(error.data.errors)) return result

  const errors = error.data.errors

  for (const field of FORM_FIELDS) {
    const message = firstMessage(errors[field])
    if (message !== null) result[field] = message
  }

  const agency = firstMessage(errors.agencyId) ?? firstMessage(errors.agency)
  if (agency !== null) result.agency = agency

  return result
}
