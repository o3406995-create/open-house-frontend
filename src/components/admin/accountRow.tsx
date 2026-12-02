import { useState, type FormEvent } from "react"
import { Link } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import FieldRow from "@/components/agentProfile/fieldRow"
import { useDeleteAdminAccountMutation, useUpdateAdminAccountMutation } from "@/store/adminApi"
import type { AdminAccountDTO } from "@/store/adminRequests"
import { errorStatus } from "@/utils/errorStatus"
import {
  formatDate,
  hasAccountChanges,
  isEmailTaken,
  roleLabel,
  serverAccountErrors,
  statusLabel,
  targetStatus,
  toAccountBody,
  toAccountForm,
  validateAccount,
  type AccountFieldErrors,
  type AccountForm,
} from "@/utils/adminAccounts"
import { adminConstants as A } from "@/common/constants"

type Mode = "view" | "edit" | "disable" | "delete"

// What happened to the account: it was changed, it is gone from the list (deleted), or it was gone already (the list is read again)
export type Outcome = "changed" | "removed" | "gone"

interface AccountRowProps {
  account: AdminAccountDTO
  // Called when something was done to the account: what to tell the administrator, and what happened
  onDone: (message: string, outcome: Outcome) => void
}

// One account of the list, with what an administrator can do to it: change the name, the e-mail and the phone, disable or
// enable it, delete it, and (for an agent that has a profile) go to the editor of its profile. Disabling and deleting ask
// first, in the row. The list is read again by the cache after a change, so the row does not keep a copy of the account.
export default function AccountRow({ account, onDone }: AccountRowProps) {
  const [updateAccount, { isLoading: updating }] = useUpdateAdminAccountMutation()
  const [deleteAccount, { isLoading: deleting }] = useDeleteAdminAccountMutation()
  const busy = updating || deleting

  const [mode, setMode] = useState<Mode>("view")
  const [form, setForm] = useState<AccountForm>(() => toAccountForm(account))
  const [errors, setErrors] = useState<AccountFieldErrors>({})
  const [message, setMessage] = useState<string | null>(null)

  const original = toAccountForm(account)
  const disabled = account.status !== A.STATUS_ACTIVE

  const open = (next: Mode) => {
    setMessage(null)
    setErrors({})
    if (next === "edit") setForm(toAccountForm(account))
    setMode(next)
  }

  const close = () => {
    setMessage(null)
    setErrors({})
    setMode("view")
  }

  const setField = (field: keyof AccountForm, value: string) => {
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => {
      const next = { ...current }
      delete next[field]
      return next
    })
    setMessage(null)
  }

  const changeStatus = async () => {
    const next = targetStatus(account.status)
    setMessage(null)

    try {
      await updateAccount({ userId: account.userId, body: { status: next } }).unwrap()
      setMode("view")
      onDone(next === A.STATUS_DISABLED ? A.DISABLED_DONE(account.name) : A.ENABLED_DONE(account.name), "changed")
    } catch (failure) {
      if (errorStatus(failure) === A.STATUS_NOT_FOUND) onDone(A.ACCOUNT_GONE, "gone")
      else setMessage(A.ACTION_ERROR)
    }
  }

  const remove = async () => {
    setMessage(null)

    try {
      await deleteAccount(account.userId).unwrap()
      onDone(A.DELETED_DONE(account.name), "removed")
    } catch (failure) {
      if (errorStatus(failure) === A.STATUS_NOT_FOUND) onDone(A.ACCOUNT_GONE, "gone")
      else setMessage(A.ACTION_ERROR)
    }
  }

  const handleSave = async (event: FormEvent) => {
    event.preventDefault()
    setMessage(null)

    const found = validateAccount(form)
    setErrors(found)

    if (Object.keys(found).length > 0) {
      setMessage(A.CHECK_FIELDS)
      return
    }

    try {
      await updateAccount({ userId: account.userId, body: toAccountBody(form, original) }).unwrap()
      setMode("view")
      onDone(A.SAVED_DONE(account.name), "changed")
    } catch (failure) {
      const status = errorStatus(failure)

      if (isEmailTaken(failure)) {
        setErrors({ email: A.EMAIL_TAKEN })
        setMessage(A.CHECK_FIELDS)
      } else if (status === A.STATUS_VALIDATION) {
        const fromServer = serverAccountErrors(failure)
        setErrors(fromServer)
        setMessage(Object.keys(fromServer).length > 0 ? A.CHECK_FIELDS : A.SAVE_ERROR)
      } else if (status === A.STATUS_CONFLICT) {
        setMessage(A.CONFLICT)
      } else if (status === A.STATUS_NOT_FOUND) {
        onDone(A.ACCOUNT_GONE, "gone")
      } else {
        setMessage(A.SAVE_ERROR)
      }
    }
  }

  const idOf = (field: string) => `account-${account.userId}-${field}`

  // ---- part 1 ends here
  return (
    <li className="p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-900">
            {account.name}
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
              {roleLabel(account.role)}
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                disabled ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"
              }`}
            >
              {statusLabel(account.status)}
            </span>
          </p>
          <p className="mt-1 break-all text-sm text-slate-600">{account.email}</p>
          <p className="mt-1 flex flex-wrap gap-x-3 text-xs text-slate-500">
            <span>{account.phone ?? A.NO_PHONE}</span>
            <span>{A.JOINED_LABEL(formatDate(account.createdAt))}</span>
            {account.agency && <span>{A.AGENCY_LABEL(account.agency.name)}</span>}
          </p>
        </div>

        {mode === "view" && (
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-label={A.EDIT_LABEL(account.name)}
              onClick={() => open("edit")}
            >
              {A.EDIT}
            </Button>
            {account.agentId !== null && (
              <Button asChild variant="outline" size="sm">
                <Link to={A.AGENT_ROUTE(account.agentId)} aria-label={A.EDIT_PROFILE_LABEL(account.name)}>
                  {A.EDIT_PROFILE}
                </Link>
              </Button>
            )}
            {disabled ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                aria-label={A.ENABLE_LABEL(account.name)}
                disabled={busy}
                onClick={changeStatus}
              >
                {A.ENABLE}
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                aria-label={A.DISABLE_LABEL(account.name)}
                onClick={() => open("disable")}
              >
                {A.DISABLE}
              </Button>
            )}
            <Button
              type="button"
              variant="destructive"
              size="sm"
              aria-label={A.DELETE_LABEL(account.name)}
              onClick={() => open("delete")}
            >
              {A.DELETE}
            </Button>
          </div>
        )}
      </div>

      {/* ---- part 2 ends here */}

      {(mode === "disable" || mode === "delete") && (
        <div className="mt-3 rounded-lg bg-slate-50 p-3">
          <p className="text-sm text-slate-700">
            {mode === "disable" ? A.DISABLE_CONFIRM(account.name) : A.DELETE_CONFIRM(account.name)}
          </p>
          <div className="mt-3 flex gap-2">
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={busy}
              onClick={mode === "disable" ? changeStatus : remove}
            >
              {mode === "disable" ? A.CONFIRM_DISABLE : A.CONFIRM_DELETE}
            </Button>
            <Button type="button" variant="outline" size="sm" disabled={busy} onClick={close}>
              {A.CANCEL}
            </Button>
          </div>
        </div>
      )}

      {mode === "edit" && (
        <form onSubmit={handleSave} noValidate aria-label={A.FORM_LABEL(account.name)} className="mt-4">
          <fieldset disabled={updating} className="min-w-0 space-y-3">
            <FieldRow id={idOf("name")} label={A.NAME_LABEL} error={errors.name}>
              <Input
                id={idOf("name")}
                value={form.name}
                onChange={(event) => setField("name", event.target.value)}
                aria-invalid={Boolean(errors.name)}
              />
            </FieldRow>
            <FieldRow id={idOf("email")} label={A.EMAIL_LABEL} error={errors.email}>
              <Input
                id={idOf("email")}
                value={form.email}
                onChange={(event) => setField("email", event.target.value)}
                aria-invalid={Boolean(errors.email)}
              />
            </FieldRow>
            <FieldRow id={idOf("phone")} label={A.PHONE_LABEL} error={errors.phone}>
              <Input
                id={idOf("phone")}
                value={form.phone}
                onChange={(event) => setField("phone", event.target.value)}
                aria-invalid={Boolean(errors.phone)}
              />
            </FieldRow>
            <div className="flex gap-2">
              <Button
                type="submit"
                size="sm"
                className="bg-blue-600 hover:bg-blue-700"
                disabled={!hasAccountChanges(form, original)}
              >
                {updating ? A.SAVING : A.SAVE}
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={close}>
                {A.CANCEL}
              </Button>
            </div>
          </fieldset>
        </form>
      )}

      {message && (
        <p role="alert" className="mt-2 text-sm text-red-600">
          {message}
        </p>
      )}
    </li>
  )
}
// the end of the row
