import type { ReactNode } from "react"
import { useSearchParams } from "react-router-dom"
import AgencyList from "@/components/agentDirectory/agencyList"
import AgentList from "@/components/agentDirectory/agentList"
import AreaSearchForm from "@/components/agentDirectory/areaSearchForm"
import MessageCard from "@/components/messageCard"
import { readDirectoryParams, toDirectoryParams } from "@/utils/agentDirectory"
import { agentDirectoryConstants as C } from "@/common/constants"

// Where the page is lives in its address: /agents (nothing chosen), /agents?area=4000 (the agencies of an area) and
// /agents?area=4000&agencyId=7 (the agents of one of them). So a refresh, a shared link and the back button all land in
// the same place. No login is checked here: nothing on the page is private.
export default function FindAgents() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { area, agencyId } = readDirectoryParams(searchParams)
  const typedArea = searchParams.get(C.AREA_PARAM)

  let results: ReactNode

  if (area === null) {
    results = <MessageCard title={C.START_TITLE} body={C.START_BODY} />
  } else if (agencyId === null) {
    results = <AgencyList key={area} area={area} />
  } else {
    results = <AgentList key={`${area}/${agencyId}`} area={area} agencyId={agencyId} />
  }

  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <h1 className="text-xl font-semibold text-slate-900">{C.PAGE_TITLE}</h1>
      <p className="mt-2 text-sm text-slate-500">{C.PAGE_SUBTITLE}</p>

      <div className="mt-6">
        <AreaSearchForm
          key={area ?? ""}
          initialValue={area ?? typedArea ?? ""}
          initiallyInvalid={typedArea !== null && area === null}
          onSearch={(next) => setSearchParams(toDirectoryParams(next))}
        />
      </div>

      <div className="mt-6">{results}</div>
    </div>
  )
}
