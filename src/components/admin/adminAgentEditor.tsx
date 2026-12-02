import { useState, type FormEvent } from "react"
import { Link } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import AgentAvatar from "@/components/agentDirectory/agentAvatar"
import AgencyPicker from "@/components/agentProfile/agencyPicker"
import AreaEditor from "@/components/agentProfile/areaEditor"
import FieldRow from "@/components/agentProfile/fieldRow"
import { useUpdateAdminAgentMutation } from "@/store/adminApi"
import type { AdminAgentDTO } from "@/store/adminRequests"
import { errorStatus } from "@/utils/errorStatus"
import { isAgentNotFound, serverLicenseError, toAdminAgentBody, validateLicense } from "@/utils/adminAgent"
import { statusLabel } from "@/utils/adminAccounts"
import {
  KEEP_AGENCY,
  hasChanges,
  serverFieldErrors,
  toProfileForm,
  validateAgency,
  validateProfile,
  type AgencyChange,
  type FieldErrors,
  type FieldName,
  type ProfileForm,
} from "@/utils/agentProfileForm"
import { adminConstants as A, agentDirectoryConstants as D, agentProfileEditConstants as E } from "@/common/constants"

interface AdminAgentEditorProps {
  agent: AdminAgentDTO
}

type Notice = { kind: "saved" } | { kind: "error"; text: string }

const CARD = "rounded-xl border border-slate-200 bg-white p-6"
const HEADING = "text-sm font-semibold text-slate-900"
const TEXTAREA_CLASS =
  "min-h-28 w-full rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20"

// The form of the profile of an agent, for an administrator. It is the form that the agent has (the same rules, boxes, areas
// and agency picker), with the license number that only an administrator can change, and without the login e-mail and the
// status, which are shown and changed from the list of accounts. A save is checked here first, then sent whole, and what the
// server says is wrong is shown at the box that it is about.
export default function AdminAgentEditor({ agent }: AdminAgentEditorProps) {
  const [updateAgent, { isLoading: saving }] = useUpdateAdminAgentMutation()

  const [saved, setSaved] = useState(agent)
  const [form, setForm] = useState<ProfileForm>(() => toProfileForm(agent))
  const [license, setLicense] = useState(agent.licenseNumber)
  const [change, setChange] = useState<AgencyChange>(KEEP_AGENCY)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [licenseError, setLicenseError] = useState<string | null>(null)
  const [notice, setNotice] = useState<Notice | null>(null)
  // How many saves worked: the picker of the agency starts again after each, so that it shows the agency that the agent has now
  const [saves, setSaves] = useState(0)
  // The picture that is shown. It takes the address of the box when the box loses focus, not on every key
  const [preview, setPreview] = useState((agent.profileImage ?? "").trim())

  const changed = hasChanges(form, toProfileForm(saved), change) || license.trim() !== saved.licenseNumber.trim()

  const clear = (field: FieldName) => {
    setErrors((current) => {
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  const setField = <K extends keyof ProfileForm>(field: K, value: ProfileForm[K]) => {
    setForm((current) => ({ ...current, [field]: value }))
    clear(field)
    setNotice(null)
  }

  const handleLicense = (value: string) => {
    setLicense(value)
    setLicenseError(null)
    setNotice(null)
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setNotice(null)

    const found = validateProfile(form)
    const agencyMessage = validateAgency(change)
    if (agencyMessage !== null) found.agency = agencyMessage
    const licenseMessage = validateLicense(license)
    setErrors(found)
    setLicenseError(licenseMessage)

    if (Object.keys(found).length > 0 || licenseMessage !== null) {
      setNotice({ kind: "error", text: E.CHECK_FIELDS })
      return
    }

    try {
      const result = await updateAgent({
        agentId: saved.agentId,
        body: toAdminAgentBody(form, change, license),
      }).unwrap()

      setSaved(result)
      setForm(toProfileForm(result))
      setLicense(result.licenseNumber)
      setPreview((result.profileImage ?? "").trim())
      setChange(KEEP_AGENCY)
      setSaves((count) => count + 1)
      setErrors({})
      setLicenseError(null)
      setNotice({ kind: "saved" })
    } catch (failure) {
      const status = errorStatus(failure)

      if (status === A.STATUS_VALIDATION) {
        const fromServer = serverFieldErrors(failure)
        const serverLicense = serverLicenseError(failure)
        setErrors(fromServer)
        setLicenseError(serverLicense)
        setNotice({
          kind: "error",
          text: Object.keys(fromServer).length > 0 || serverLicense !== null ? E.CHECK_FIELDS : A.AGENT_SAVE_ERROR,
        })
      } else if (isAgentNotFound(failure)) {
        setNotice({ kind: "error", text: A.AGENT_GONE })
      } else if (status === A.STATUS_NOT_FOUND) {
        setErrors({ agency: A.AGENCY_NOT_FOUND })
        setNotice({ kind: "error", text: E.CHECK_FIELDS })
      } else if (status === A.STATUS_CONFLICT) {
        setNotice({ kind: "error", text: A.AGENT_CONFLICT })
      } else {
        setNotice({ kind: "error", text: A.AGENT_SAVE_ERROR })
      }
    }
  }

  // ---- part 1 ends here
  return (
    <form onSubmit={handleSubmit} noValidate>
      <fieldset disabled={saving} className="min-w-0 space-y-6">
        <section aria-label={A.ACCOUNT_SECTION_TITLE} className={CARD}>
          <h2 className={HEADING}>{A.ACCOUNT_SECTION_TITLE}</h2>
          <div className="mt-4 space-y-4">
            <FieldRow id="agent-login" label={A.LOGIN_EMAIL_LABEL} help={A.LOGIN_EMAIL_HELP}>
              <Input id="agent-login" value={saved.email} readOnly />
            </FieldRow>
            <FieldRow id="agent-status" label={A.STATUS_LABEL}>
              <Input id="agent-status" value={statusLabel(saved.status)} readOnly />
            </FieldRow>
            <FieldRow id="agent-license" label={A.LICENSE_LABEL} error={licenseError ?? undefined}>
              <Input
                id="agent-license"
                value={license}
                onChange={(event) => handleLicense(event.target.value)}
                aria-invalid={licenseError !== null}
              />
            </FieldRow>
          </div>
        </section>

        <section aria-label={E.DETAILS_TITLE} className={CARD}>
          <div className="flex items-center justify-between gap-4">
            <h2 className={HEADING}>{E.DETAILS_TITLE}</h2>
            {saved.published && saved.status === A.STATUS_ACTIVE && (
              <Link to={D.DETAIL_ROUTE(saved.agentId)} className="text-sm font-medium text-blue-600 hover:underline">
                {A.VIEW_PUBLIC}
              </Link>
            )}
          </div>

          <div className="mt-4 space-y-4">
            <AgentAvatar name={form.name} imageUrl={preview === "" ? null : preview} size="lg" />

            <FieldRow id="agent-name" label={E.NAME_LABEL} error={errors.name}>
              <Input
                id="agent-name"
                value={form.name}
                onChange={(event) => setField("name", event.target.value)}
                aria-invalid={Boolean(errors.name)}
              />
            </FieldRow>
            <FieldRow id="agent-phone" label={E.PHONE_LABEL} error={errors.phone}>
              <Input
                id="agent-phone"
                value={form.phone}
                onChange={(event) => setField("phone", event.target.value)}
                aria-invalid={Boolean(errors.phone)}
              />
            </FieldRow>
            <FieldRow
              id="agent-contact-email"
              label={E.CONTACT_EMAIL_LABEL}
              help={E.CONTACT_EMAIL_HELP}
              error={errors.contactEmail}
            >
              <Input
                id="agent-contact-email"
                value={form.contactEmail}
                onChange={(event) => setField("contactEmail", event.target.value)}
                aria-invalid={Boolean(errors.contactEmail)}
              />
            </FieldRow>
            <FieldRow
              id="agent-bio"
              label={E.BIO_LABEL}
              help={E.BIO_COUNT(form.bio.length, E.BIO_MAX_LENGTH)}
              error={errors.bio}
            >
              <textarea
                id="agent-bio"
                value={form.bio}
                onChange={(event) => setField("bio", event.target.value)}
                aria-invalid={Boolean(errors.bio)}
                className={TEXTAREA_CLASS}
              />
            </FieldRow>
            <FieldRow id="agent-image" label={E.IMAGE_LABEL} help={E.IMAGE_HELP} error={errors.profileImage}>
              <Input
                id="agent-image"
                value={form.profileImage}
                onChange={(event) => setField("profileImage", event.target.value)}
                onBlur={() => setPreview(form.profileImage.trim())}
                aria-invalid={Boolean(errors.profileImage)}
              />
            </FieldRow>
            <FieldRow id="agent-website" label={E.WEBSITE_LABEL} error={errors.website}>
              <Input
                id="agent-website"
                value={form.website}
                onChange={(event) => setField("website", event.target.value)}
                aria-invalid={Boolean(errors.website)}
              />
            </FieldRow>

            <div>
              <label className="flex items-center gap-2 text-sm font-medium text-slate-900">
                <input
                  type="checkbox"
                  checked={form.published}
                  onChange={(event) => setField("published", event.target.checked)}
                />
                {E.PUBLISHED_LABEL}
              </label>
              <p className="mt-1 text-xs text-slate-500">{form.published ? E.PUBLISHED_ON : E.PUBLISHED_OFF}</p>
            </div>
          </div>
        </section>

        {/* ---- part 2 ends here */}

        <section aria-label={E.AREAS_TITLE} className={CARD}>
          <h2 className={HEADING}>{E.AREAS_TITLE}</h2>
          <p className="mb-3 mt-1 text-xs text-slate-500">{E.AREAS_HELP}</p>
          <AreaEditor
            areas={form.serviceAreas}
            onChange={(next) => setField("serviceAreas", next)}
            error={errors.serviceAreas}
          />
        </section>

        <section aria-label={E.AGENCY_TITLE} className={CARD}>
          <h2 className={`mb-3 ${HEADING}`}>{E.AGENCY_TITLE}</h2>
          <AgencyPicker
            key={saves}
            current={saved.agency}
            change={change}
            onChange={(next) => {
              setChange(next)
              clear("agency")
              setNotice(null)
            }}
            error={errors.agency}
          />
        </section>

        <div className="flex flex-wrap items-center gap-4">
          <Button type="submit" className="bg-blue-600 hover:bg-blue-700" disabled={saving || !changed}>
            {saving ? E.SAVING : E.SAVE}
          </Button>
          {notice?.kind === "saved" && (
            <p role="status" className="text-sm text-green-700">
              {A.AGENT_SAVED}
            </p>
          )}
          {notice?.kind === "error" && (
            <p role="alert" className="text-sm text-red-600">
              {notice.text}
            </p>
          )}
        </div>
      </fieldset>
    </form>
  )
}
// the end of the editor
