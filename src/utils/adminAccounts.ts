import { adminConstants as A, agentProfileEditConstants as E } from "@/common/constants"
import { errorStatus } from "@/utils/errorStatus"
import type { AdminAccountDTO, UpdateAccountBody } from "@/store/adminRequests"

// Only an administrator opens the pages of the administrator
export function isAdmin(role: string | null | undefined): boolean {
  return role === A.ROLE
}

export function roleLabel(role: string): string {
  return A.ROLE_LABELS[role] ?? role
}

export function statusLabel(status: string): string {
  return A.STATUS_LABELS[status] ?? status
}

// The status that the button of an account sets: an active account is disabled, anything else is enabled
export function targetStatus(status: string): string {
  return status === A.STATUS_ACTIVE ? A.STATUS_DISABLED : A.STATUS_ACTIVE
}

export function totalPages(total: number, pageSize: number): number {
  return Math.max(1, Math.ceil(total / pageSize))
}

// Where the page is in the list, in numbers: "21-40" of 45
export function pageRange(page: number, pageSize: number, total: number): { from: number; to: number } {
  if (total === 0) return { from: 0, to: 0 }

  return { from: (page - 1) * pageSize + 1, to: Math.min(total, page * pageSize) }
}

// The page to show after an account was removed from the list: the last account of a page that is not the first takes the
// page away, so that the list does not open on an empty page
export function pageAfterRemoval(page: number, shownOnPage: number): number {
  return shownOnPage <= 1 && page > 1 ? page - 1 : page
}

// The day, as a person reads it ("2 Dec 2026"), in the time zone of the browser unless one is given. "" for a date that
// is not one.
export function formatDate(iso: string, timeZone?: string): string {
  const time = Date.parse(iso)

  if (Number.isNaN(time)) return ""

  return new Intl.DateTimeFormat("en-AU", { day: "numeric", month: "short", year: "numeric", timeZone }).format(
    new Date(time),
  )
}

// What the form of an account holds: text for every box (an empty box is an empty text)
export interface AccountForm {
  name: string
  email: string
  phone: string
}

export type AccountField = keyof AccountForm
export type AccountFieldErrors = Partial<Record<AccountField, string>>

export function toAccountForm(account: Pick<AdminAccountDTO, "name" | "email" | "phone">): AccountForm {
  return { name: account.name, email: account.email, phone: account.phone ?? "" }
}

// What is left when the space at the ends is taken away; null when nothing is left
function orNull(value: string): string | null {
  const trimmed = value.trim()

  return trimmed === "" ? null : trimmed
}

// A message for each field that the server would refuse. The phone may be empty: it empties the phone.
export function validateAccount(form: AccountForm): AccountFieldErrors {
  const errors: AccountFieldErrors = {}

  const name = form.name.trim()
  if (name.length < 1 || name.length > E.NAME_MAX_LENGTH) errors.name = A.NAME_ERROR

  const email = form.email.trim()
  if (email.length < 1 || email.length > E.EMAIL_MAX_LENGTH || !E.EMAIL_PATTERN.test(email)) {
    errors.email = A.EMAIL_ERROR
  }

  const phone = orNull(form.phone)
  if (phone !== null && !E.PHONE_PATTERN.test(phone)) errors.phone = A.PHONE_ERROR

  return errors
}

// What is sent when the administrator saves: only what is not what it was. The e-mail is compared without regard to
// capitals, because the server writes it in small letters.
export function toAccountBody(form: AccountForm, original: AccountForm): UpdateAccountBody {
  const body: UpdateAccountBody = {}

  if (form.name.trim() !== original.name.trim()) body.name = form.name.trim()
  if (form.email.trim().toLowerCase() !== original.email.trim().toLowerCase()) body.email = form.email.trim()

  const phone = orNull(form.phone)
  if (phone !== orNull(original.phone)) body.phone = phone

  return body
}

export function hasAccountChanges(form: AccountForm, original: AccountForm): boolean {
  return Object.keys(toAccountBody(form, original)).length > 0
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

// Whether the server refused because the e-mail belongs to another account (and not because of a change at the same time)
export function isEmailTaken(error: unknown): boolean {
  return (
    errorStatus(error) === A.STATUS_CONFLICT &&
    isRecord(error) &&
    isRecord(error.data) &&
    error.data.message === A.EMAIL_TAKEN_MESSAGE
  )
}

const FORM_FIELDS: AccountField[] = ["name", "email", "phone"]

// What the server says is wrong, field by field: the body of a 400 is { message, errors: { field: [messages] } }
export function serverAccountErrors(error: unknown): AccountFieldErrors {
  const result: AccountFieldErrors = {}

  if (!isRecord(error) || !isRecord(error.data) || !isRecord(error.data.errors)) return result

  const errors = error.data.errors

  for (const field of FORM_FIELDS) {
    const messages = errors[field]
    if (Array.isArray(messages) && typeof messages[0] === "string") result[field] = messages[0]
  }

  return result
}
