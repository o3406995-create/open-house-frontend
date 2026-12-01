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

// The public directory: the agencies of an area, the agents of an area, and the profile of one agent. They are added to
// the same API as the other requests (the same server address and the same store). None of them needs a login, and none
// has a tag: a page asks again when it opens.
export const agentDirectoryApi = propertiesApi.injectEndpoints({
  endpoints: (builder) => ({
    getAgencies: builder.query<AgenciesPageDTO, AgenciesParams>({
      query: agenciesRequest,
    }),

    getAgents: builder.query<AgentsPageDTO, AgentsParams>({
      query: agentsRequest,
    }),

    getAgentProfile: builder.query<AgentProfileDTO, number>({
      query: agentProfileRequest,
      transformResponse: (response: { agent: AgentProfileDTO }) => response.agent,
    }),
  }),
})

export const { useGetAgenciesQuery, useGetAgentsQuery, useGetAgentProfileQuery } = agentDirectoryApi
