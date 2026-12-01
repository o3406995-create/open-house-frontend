import { propertiesApi } from "./propertiesApi"
import {
  agenciesRequest,
  agentProfileRequest,
  agentsRequest,
  type AgenciesPageDTO,
  type AgenciesParams,
  type AgentProfileDTO,
  type AgentsPageDTO,
  type AgentsParams,
} from "./agentDirectoryRequests"
import { agentProfileEditConstants as E } from "@/common/constants"

// Two cache tags are added to the same API as the other requests: one for what the public directory shows, and one for
// the profile that an agent edits. Saving a profile makes both stale, so that the directory is read again.
const taggedApi = propertiesApi.enhanceEndpoints({ addTagTypes: [E.DIRECTORY_TAG, E.OWN_PROFILE_TAG] })

// The public directory: the agencies of an area, the agents of an area, and the profile of one agent. They are added to
// the same API as the other requests (the same server address and the same store). None of them needs a login, and all
// of them have the directory tag.
export const agentDirectoryApi = taggedApi.injectEndpoints({
  endpoints: (builder) => ({
    getAgencies: builder.query<AgenciesPageDTO, AgenciesParams>({
      query: agenciesRequest,
      providesTags: [E.DIRECTORY_TAG],
    }),

    getAgents: builder.query<AgentsPageDTO, AgentsParams>({
      query: agentsRequest,
      providesTags: [E.DIRECTORY_TAG],
    }),

    getAgentProfile: builder.query<AgentProfileDTO, number>({
      query: agentProfileRequest,
      transformResponse: (response: { agent: AgentProfileDTO }) => response.agent,
      providesTags: [E.DIRECTORY_TAG],
    }),
  }),
})

export const { useGetAgenciesQuery, useGetAgentsQuery, useGetAgentProfileQuery } = agentDirectoryApi
