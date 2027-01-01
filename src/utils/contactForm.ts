import { ApiError } from "@/api/client"
import { getApiErrorMessage } from "@/api/errors"
import type { ApiValidationError, ContactRequest } from "@/api/types"
import { contactUsConstants as C } from "@/common/constants"

export type ContactField = "name" | "email" | "message"

export interface ContactForm {
  name: string
  email: string
  message: string
}

export type ContactErrors = Partial<Record<ContactField, string>>

export const EMPTY_CONTACT_FORM: ContactForm = { name: "", email: "", message: "" }

const FIELDS: readonly ContactField[] = ["name", "email", "message"]
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// What the server counts: the text without the spaces at its two ends
export const messageLength = (message: string): number => message.trim().length

// What is wrong with the form, per field; an empty object when it can be sent
export function validateContact(form: ContactForm): ContactErrors {
  const errors: ContactErrors = {}
  const name = form.name.trim()
  const email = form.email.trim()
  const length = messageLength(form.message)

  if (name === "") errors.name = C.NAME_REQUIRED
  else if (name.length > C.NAME_MAX_LENGTH) errors.name = C.NAME_TOO_LONG

  if (email === "") errors.email = C.EMAIL_REQUIRED
  else if (!EMAIL_REGEX.test(email)) errors.email = C.EMAIL_INVALID

  if (length === 0) errors.message = C.MESSAGE_REQUIRED
  else if (length > C.MESSAGE_MAX_LENGTH) errors.message = C.MESSAGE_TOO_LONG

  return errors
}

export function toContactRequest(form: ContactForm): ContactRequest {
  return { name: form.name.trim(), email: form.email.trim(), message: form.message.trim() }
}

// The fields that a 400 of the server names, with the first message of each; empty for any other error
export function serverContactErrors(error: unknown): ContactErrors {
  if (!(error instanceof ApiError) || error.status !== 400) return {}

  const fromServer = (error.data as ApiValidationError | null)?.errors
  if (!fromServer) return {}

  const errors: ContactErrors = {}
  for (const field of FIELDS) {
    const message = fromServer[field]?.[0]
    if (message) errors[field] = message
  }
  return errors
}

// What to tell the visitor when the message was not sent. An answer of the server says why in words that were written for
// this page (too many messages, cannot be received now), so those words are shown; with none, the general message is shown.
// When there was no answer at all (fetch itself failed), the visitor is told to check the connection.
export function sendErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    // An answer without words has only the text that the client makes up ("Request failed with status code ..."), which is not for a visitor
    const words = (error.data as { message?: unknown } | null)?.message
    return typeof words === "string" ? getApiErrorMessage(error, C.ERROR_GENERIC) : C.ERROR_GENERIC
  }

  return C.ERROR_NETWORK
}
