import { useEffect, useRef, useState } from "react"
import { useForm, useWatch } from "react-hook-form"
import { CheckCircle2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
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
  type ContactField,
  type ContactForm,
} from "@/utils/contactForm"

const CARD = "rounded-xl border border-slate-200 bg-white p-6"

// The rule of a box: what validateContact says about it, so that the page and the helper can never disagree
const rule = (field: ContactField) => ({
  validate: (_value: string, values: ContactForm) => validateContact(values)[field] ?? true,
})

// The page where anybody, signed in or not, can write to the owner of the site. The form is checked here first, and what the
// server says is wrong is shown at the box that it is about. Whatever the visitor wrote stays in the form when the message
// could not be sent, so nothing has to be typed twice.
export default function ContactUs() {
  const {
    register,
    handleSubmit,
    control,
    reset,
    setError,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<ContactForm>({ defaultValues: EMPTY_CONTACT_FORM })
  const [failure, setFailure] = useState<string | null>(null)
  const [sent, setSent] = useState(false)

  const headingRef = useRef<HTMLHeadingElement>(null)
  // True only after the visitor asked for another message, so that the first visit does not take the focus
  const backToForm = useRef(false)

  const message = useWatch({ control, name: "message" })

  // The button that was pressed is gone when the page changes, so the focus goes to what replaced it: the thanks after a
  // send (which a screen reader then reads), or the first box when the form comes back
  useEffect(() => {
    if (sent) headingRef.current?.focus()
    else if (backToForm.current) setFocus("name")
  }, [sent, setFocus])

  const handleSendAnother = () => {
    backToForm.current = true
    setSent(false)
  }

  const onSubmit = async (values: ContactForm) => {
    try {
      await contactApi.send(toContactRequest(values))
      reset(EMPTY_CONTACT_FORM)
      setSent(true)
    } catch (err) {
      const fromServer = Object.entries(serverContactErrors(err)) as [ContactField, string][]
      if (fromServer.length > 0) {
        for (const [field, text] of fromServer) setError(field, { type: "server", message: text })
      } else {
        setFailure(sendErrorMessage(err))
      }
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
          <h2 ref={headingRef} tabIndex={-1} className="text-lg font-semibold text-slate-900 outline-none">
            {C.SUCCESS_TITLE}
          </h2>
          <p className="mt-1 text-sm text-slate-600">{C.SUCCESS_TEXT}</p>
          <Button type="button" variant="outline" className="mt-5" onClick={handleSendAnother}>
            {C.SEND_ANOTHER}
          </Button>
        </section>
      ) : (
        <form
          onSubmit={(event) => {
            // The message about the last try goes away as soon as the visitor tries again
            setFailure(null)
            void handleSubmit(onSubmit)(event)
          }}
          noValidate
          className={`${CARD} space-y-4`}
        >
          <FieldRow id="contact-name" label={C.NAME_LABEL} error={errors.name?.message}>
            <Input
              id="contact-name"
              autoComplete="name"
              aria-invalid={Boolean(errors.name)}
              {...register("name", rule("name"))}
            />
          </FieldRow>
          <FieldRow id="contact-email" label={C.EMAIL_LABEL} help={C.EMAIL_HELP} error={errors.email?.message}>
            <Input
              id="contact-email"
              type="email"
              autoComplete="email"
              aria-invalid={Boolean(errors.email)}
              {...register("email", rule("email"))}
            />
          </FieldRow>
          <FieldRow
            id="contact-message"
            label={C.MESSAGE_LABEL}
            help={C.COUNT(messageLength(message), C.MESSAGE_MAX_LENGTH)}
            error={errors.message?.message}
          >
            <Textarea
              id="contact-message"
              className="min-h-36"
              aria-invalid={Boolean(errors.message)}
              {...register("message", rule("message"))}
            />
          </FieldRow>

          {failure && (
            <p role="alert" className="text-sm text-red-600">
              {failure}
            </p>
          )}

          <Button type="submit" disabled={isSubmitting} className="bg-blue-600 hover:bg-blue-700">
            {isSubmitting ? C.SENDING : C.SUBMIT}
          </Button>
        </form>
      )}
    </div>
  )
}
