import { useState, type FormEvent } from "react"
import { CheckCircle2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import FieldRow from "@/components/agentProfile/fieldRow"
import { contactApi } from "@/api/contact"
import { contactUsConstants as C } from "@/common/constants"
import {
  EMPTY_CONTACT_FORM,
  messageLength,
  sendErrorMessage,
  serverContactErrors,
  toContactRequest,
  validateContact,
  type ContactErrors,
  type ContactField,
  type ContactForm,
} from "@/utils/contactForm"

const CARD = "rounded-xl border border-slate-200 bg-white p-6"
const TEXTAREA_CLASS =
  "min-h-36 w-full rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20"

// The page where anybody, signed in or not, can write to the owner of the site. The form is checked here first, and what the
// server says is wrong is shown at the field that it is about. Whatever the visitor wrote stays in the form when the message
// could not be sent, so nothing has to be typed twice.
export default function ContactUs() {
  const [form, setForm] = useState<ContactForm>(EMPTY_CONTACT_FORM)
  const [errors, setErrors] = useState<ContactErrors>({})
  const [failure, setFailure] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)

  const used = messageLength(form.message)

  const setField = (field: ContactField, value: string) => {
    setForm((current) => ({ ...current, [field]: value }))
    // The message about a field goes away as soon as the visitor changes it
    setErrors((current) => {
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (sending) return

    const found = validateContact(form)
    setErrors(found)
    setFailure(null)
    if (Object.keys(found).length > 0) return

    setSending(true)
    try {
      await contactApi.send(toContactRequest(form))
      setForm(EMPTY_CONTACT_FORM)
      setSent(true)
    } catch (err) {
      const fromServer = serverContactErrors(err)
      if (Object.keys(fromServer).length > 0) setErrors(fromServer)
      else setFailure(sendErrorMessage(err))
    } finally {
      setSending(false)
    }
  }

  return (
    <div>
      <h1 className="mb-4 text-4xl font-semibold text-slate-900">{C.TITLE}</h1>
      {/* The space is on a div: the base styles of the site give a p (and a heading) a margin of their own */}
      <div className="mb-6">
        <p className="text-slate-600">{C.INTRO}</p>
      </div>

      {sent ? (
        <section role="status" className={`${CARD} text-center`}>
          <CheckCircle2 className="mx-auto mb-3 h-10 w-10 text-green-600" aria-hidden="true" />
          <h2 className="text-lg font-semibold text-slate-900">{C.SUCCESS_TITLE}</h2>
          <p className="mt-1 text-sm text-slate-600">{C.SUCCESS_TEXT}</p>
          <Button type="button" variant="outline" className="mt-5" onClick={() => setSent(false)}>
            {C.SEND_ANOTHER}
          </Button>
        </section>
      ) : (
        <form onSubmit={(event) => void submit(event)} noValidate className={`${CARD} space-y-4`}>
          <FieldRow id="contact-name" label={C.NAME_LABEL} error={errors.name}>
            <Input
              id="contact-name"
              value={form.name}
              autoComplete="name"
              onChange={(event) => setField("name", event.target.value)}
              aria-invalid={Boolean(errors.name)}
            />
          </FieldRow>
          <FieldRow id="contact-email" label={C.EMAIL_LABEL} help={C.EMAIL_HELP} error={errors.email}>
            <Input
              id="contact-email"
              type="email"
              value={form.email}
              autoComplete="email"
              onChange={(event) => setField("email", event.target.value)}
              aria-invalid={Boolean(errors.email)}
            />
          </FieldRow>
          <FieldRow
            id="contact-message"
            label={C.MESSAGE_LABEL}
            help={C.COUNT(used, C.MESSAGE_MAX_LENGTH)}
            error={errors.message}
          >
            <textarea
              id="contact-message"
              value={form.message}
              onChange={(event) => setField("message", event.target.value)}
              aria-invalid={Boolean(errors.message)}
              className={TEXTAREA_CLASS}
            />
          </FieldRow>

          {failure && (
            <p role="alert" className="text-sm text-red-600">
              {failure}
            </p>
          )}

          <Button type="submit" disabled={sending} className="bg-blue-600 hover:bg-blue-700">
            {sending ? C.SENDING : C.SUBMIT}
          </Button>
        </form>
      )}
    </div>
  )
}
