import { agentDirectoryApi } from "./agentDirectoryApi"
import {
  ownProfileRequest,
  updateProfileRequest,
  type OwnAgentProfileDTO,
  type UpdateProfileBody,
} from "./agentProfileRequests"
import { agentProfileEditConstants as E } from "@/common/constants"

// The profile of the agent that is logged in (AGENT accounts only), and the request that changes it. A save makes the
// public directory and the profile stale, so that both are read again.
export const agentProfileApi = agentDirectoryApi.injectEndpoints({
  endpoints: (builder) => ({
    getOwnProfile: builder.query<OwnAgentProfileDTO, void>({
      query: ownProfileRequest,
      transformResponse: (response: { profile: OwnAgentProfileDTO }) => response.profile,
      // The form copies the profile when it opens, so nothing is kept for a later visit: it opens on what the server has
      keepUnusedDataFor: 0,
      providesTags: [E.OWN_PROFILE_TAG],
    }),

    updateOwnProfile: builder.mutation<OwnAgentProfileDTO, UpdateProfileBody>({
      query: updateProfileRequest,
      transformResponse: (response: { profile: OwnAgentProfileDTO }) => response.profile,
      invalidatesTags: [E.DIRECTORY_TAG, E.OWN_PROFILE_TAG],
    }),
  }),
})

export const { useGetOwnProfileQuery, useUpdateOwnProfileMutation } = agentProfileApi
