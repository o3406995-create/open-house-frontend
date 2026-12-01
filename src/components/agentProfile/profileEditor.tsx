import { useState, type FormEvent } from "react"
import { Link } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import AgentAvatar from "@/components/agentDirectory/agentAvatar"
import AgencyPicker from "./agencyPicker"
import AreaEditor from "./areaEditor"
import FieldRow from "./fieldRow"
import { useUpdateOwnProfileMutation } from "@/store/agentProfileApi"
import { useAppDispatch, useAppSelector } from "@/store/hooks"
import { setUser } from "@/store/authSlice"
import type { OwnAgentProfileDTO } from "@/store/agentProfileRequests"
import { errorStatus } from "@/utils/errorStatus"
import {
  KEEP_AGENCY,
  hasChanges,
  serverFieldErrors,
  toProfileForm,
  toUpdateBody,
  validateAgency,
  validateProfile,
  type AgencyChange,
  type FieldErrors,
  type FieldName,
  type ProfileForm,
} from "@/utils/agentProfileForm"
import { agentDirectoryConstants as D, agentProfileEditConstants as E } from "@/common/constants"

interface ProfileEditorProps {
  profile: OwnAgentProfileDTO
}

type Notice = { kind: "saved" } | { kind: "error"; text: string }

const CARD = "rounded-xl border border-slate-200 bg-white p-6"
const HEADING = "text-sm font-semibold text-slate-900"
const TEXTAREA_CLASS =
  "min-h-28 w-full rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20"

// The form of the profile of an agent. It holds what the server has (what the profile was when the page opened, and what
// a save answered), and what the agent has typed. A save is checked here first, then sent whole, and what the server
// says is wrong is shown at the field that it is about.
export default function ProfileEditor({ profile }: ProfileEditorProps) {
  const dispatch = useAppDispatch()
  const user = useAppSelector((state) => state.auth.user)
  const [updateProfile, { isLoading: saving }] = useUpdateOwnProfileMutation()

  const [saved, setSaved] = useState(profile)
  const [form, setForm] = useState<ProfileForm>(() => toProfileForm(profile))
  const [change, setChange] = useState<AgencyChange>(KEEP_AGENCY)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [notice, setNotice] = useState<Notice | null>(null)
  // How many saves worked: the picker of the agency starts again after each, so that it shows the agency that the agent has now
  const [saves, setSaves] = useState(0)
  // The picture that is shown. It takes the address of the box when the box loses focus, not on every key, so that an address
  // that is half typed is never asked for
  const [preview, setPreview] = useState((profile.profileImage ?? "").trim())

  const changed = hasChanges(form, toProfileForm(saved), change)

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

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setNotice(null)

    const found = validateProfile(form)
    const agencyMessage = validateAgency(change)
    if (agencyMessage !== null) found.agency = agencyMessage
    setErrors(found)

    if (Object.keys(found).length > 0) {
      setNotice({ kind: "error", text: E.CHECK_FIELDS })
      return
    }

    try {
      const result = await updateProfile(toUpdateBody(form, change)).unwrap()

      setSaved(result)
      setForm(toProfileForm(result))
      setPreview((result.profileImage ?? "").trim())
      setChange(KEEP_AGENCY)
      setSaves((count) => count + 1)
      setErrors({})
      setNotice({ kind: "saved" })
      // The name in the navigation bar is the one that was stored when the agent logged in
      if (user) dispatch(setUser({ ...user, name: result.name }))
    } catch (failure) {
      const status = errorStatus(failure)

      if (status === E.STATUS_VALIDATION) {
        const fromServer = serverFieldErrors(failure)
        setErrors(fromServer)
        setNotice({ kind: "error", text: Object.keys(fromServer).length > 0 ? E.CHECK_FIELDS : E.SAVE_ERROR })
      } else if (status === E.STATUS_AGENCY_NOT_FOUND) {
        setErrors({ agency: E.AGENCY_NOT_FOUND })
        setNotice({ kind: "error", text: E.CHECK_FIELDS })
      } else if (status === E.STATUS_CONFLICT) {
        setNotice({ kind: "error", text: E.CONFLICT })
      } else {
        setNotice({ kind: "error", text: E.SAVE_ERROR })
      }
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <fieldset disabled={saving} className="min-w-0 space-y-6">
        <section aria-label={E.ACCOUNT_TITLE} className={CARD}>
          <h2 className={HEADING}>{E.ACCOUNT_TITLE}</h2>
          <div className="mt-4 space-y-4">
            <FieldRow id="profile-login" label={E.LOGIN_EMAIL_LABEL} help={E.LOGIN_EMAIL_HELP}>
              <Input id="profile-login" value={saved.email} readOnly />
            </FieldRow>
            <FieldRow id="profile-license" label={E.LICENSE_LABEL} help={E.LICENSE_HELP}>
              <Input id="profile-license" value={saved.licenseNumber} readOnly />
            </FieldRow>
          </div>
        </section>

        <section aria-label={E.DETAILS_TITLE} className={CARD}>
          <div className="flex items-center justify-between gap-4">
            <h2 className={HEADING}>{E.DETAILS_TITLE}</h2>
            {saved.published && (
              <Link to={D.DETAIL_ROUTE(saved.agentId)} className="text-sm font-medium text-blue-600 hover:underline">
                {E.VIEW_PUBLIC}
              </Link>
            )}
          </div>

          <div className="mt-4 space-y-4">
            <AgentAvatar name={form.name} imageUrl={preview === "" ? null : preview} size="lg" />

            <FieldRow id="profile-name" label={E.NAME_LABEL} error={errors.name}>
              <Input
                id="profile-name"
                value={form.name}
                onChange={(event) => setField("name", event.target.value)}
                aria-invalid={Boolean(errors.name)}
              />
            </FieldRow>
            <FieldRow id="profile-phone" label={E.PHONE_LABEL} error={errors.phone}>
              <Input
                id="profile-phone"
                value={form.phone}
                onChange={(event) => setField("phone", event.target.value)}
                aria-invalid={Boolean(errors.phone)}
              />
            </FieldRow>
            <FieldRow
              id="profile-contact-email"
              label={E.CONTACT_EMAIL_LABEL}
              help={E.CONTACT_EMAIL_HELP}
              error={errors.contactEmail}
            >
              <Input
                id="profile-contact-email"
                value={form.contactEmail}
                onChange={(event) => setField("contactEmail", event.target.value)}
                aria-invalid={Boolean(errors.contactEmail)}
              />
            </FieldRow>
            <FieldRow
              id="profile-bio"
              label={E.BIO_LABEL}
              help={E.BIO_COUNT(form.bio.length, E.BIO_MAX_LENGTH)}
              error={errors.bio}
            >
              <textarea
                id="profile-bio"
                value={form.bio}
                onChange={(event) => setField("bio", event.target.value)}
                aria-invalid={Boolean(errors.bio)}
                className={TEXTAREA_CLASS}
              />
            </FieldRow>
            <FieldRow id="profile-image" label={E.IMAGE_LABEL} help={E.IMAGE_HELP} error={errors.profileImage}>
              <Input
                id="profile-image"
                value={form.profileImage}
                onChange={(event) => setField("profileImage", event.target.value)}
                onBlur={() => setPreview(form.profileImage.trim())}
                aria-invalid={Boolean(errors.profileImage)}
              />
            </FieldRow>
            <FieldRow id="profile-website" label={E.WEBSITE_LABEL} error={errors.website}>
              <Input
                id="profile-website"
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
              {E.SAVED}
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
