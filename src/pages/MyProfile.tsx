import type { ReactNode } from "react"
import { Button } from "@/components/ui/button"
import ListSkeleton from "@/components/listSkeleton"
import MessageCard from "@/components/messageCard"
import ProfileEditor from "@/components/agentProfile/profileEditor"
import { useGetOwnProfileQuery } from "@/store/agentProfileApi"
import { useAppSelector } from "@/store/hooks"
import { isNoProfile } from "@/utils/agentProperties"
import { canEditProfile } from "@/utils/agentProfileForm"
import { agentProfileEditConstants as E } from "@/common/constants"

// The page where an agent edits the public profile. Only an agent has one: for the other accounts the request is skipped,
// not made (the server would answer 403).
export default function MyProfile() {
  const role = useAppSelector((state) => state.auth.user?.role)
  const allowed = canEditProfile(role)

  // Asked again whenever the page opens, so that the form always starts from what the server has
  const { data, error, isLoading, refetch } = useGetOwnProfileQuery(undefined, {
    skip: !allowed,
    refetchOnMountOrArgChange: true,
  })

  let body: ReactNode

  if (!allowed) {
    body = <MessageCard title={E.NOT_AGENT_TITLE} body={E.NOT_AGENT_BODY} />
  } else if (isLoading) {
    body = <ListSkeleton label={E.LOADING_LABEL} rows={1} />
  } else if (isNoProfile(error)) {
    body = <MessageCard title={E.NO_PROFILE_TITLE} body={E.NO_PROFILE_BODY} />
  } else if (error || !data) {
    body = (
      <MessageCard title={E.LOAD_ERROR_TITLE} body={E.LOAD_ERROR_BODY} alert>
        <Button type="button" onClick={() => refetch()}>
          {E.RETRY}
        </Button>
      </MessageCard>
    )
  } else {
    body = <ProfileEditor profile={data} />
  }

  return (
    <div className="mx-auto max-w-3xl px-6 py-10">
      <h1 className="text-xl font-semibold text-slate-900">{E.PAGE_TITLE}</h1>
      <p className="mt-2 text-sm text-slate-500">{E.PAGE_SUBTITLE}</p>
      <div className="mt-6">{body}</div>
    </div>
  )
}
