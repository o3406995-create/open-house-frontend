import { agentDirectoryApi } from "./agentDirectoryApi"
import {
  accountListRequest,
  adminAgentRequest,
  deleteAccountRequest,
  updateAccountRequest,
  updateAdminAgentRequest,
  type AccountListParams,
  type AdminAccountDTO,
  type AdminAccountsPage,
  type AdminAgentDTO,
  type UpdateAccountBody,
  type UpdateAdminAgentBody,
} from "./adminRequests"
import { adminConstants as A, agentProfileEditConstants as E } from "@/common/constants"

// Two cache tags are added to the same API as the other requests: one for the list of accounts, and one for an agent that
// the administrator edits. A change to an account or to an agent makes the public directory stale too (a disabled or deleted
// agent leaves it), so that the directory is read again.
const taggedApi = agentDirectoryApi.enhanceEndpoints({ addTagTypes: [A.ACCOUNTS_TAG, A.AGENT_TAG] })

// What the administrator does: the list of accounts, a change to an account, its removal, and the profile of an agent
// with the request that changes it. None of them is made for an account that is not an administrator (the server answers 403).
export const adminApi = taggedApi.injectEndpoints({
  endpoints: (builder) => ({
    getAdminAccounts: builder.query<AdminAccountsPage, AccountListParams>({
      query: accountListRequest,
      providesTags: [A.ACCOUNTS_TAG],
    }),

    updateAdminAccount: builder.mutation<AdminAccountDTO, { userId: number; body: UpdateAccountBody }>({
      query: ({ userId, body }) => updateAccountRequest(userId, body),
      transformResponse: (response: { account: AdminAccountDTO }) => response.account,
      invalidatesTags: [A.ACCOUNTS_TAG, A.AGENT_TAG, E.DIRECTORY_TAG],
    }),

    deleteAdminAccount: builder.mutation<void, number>({
      query: deleteAccountRequest,
      invalidatesTags: [A.ACCOUNTS_TAG, A.AGENT_TAG, E.DIRECTORY_TAG],
    }),

    getAdminAgent: builder.query<AdminAgentDTO, number>({
      query: adminAgentRequest,
      transformResponse: (response: { agent: AdminAgentDTO }) => response.agent,
      // The form copies the agent when it opens, so nothing is kept for a later visit: it opens on what the server has
      keepUnusedDataFor: 0,
      providesTags: [A.AGENT_TAG],
    }),

    updateAdminAgent: builder.mutation<AdminAgentDTO, { agentId: number; body: UpdateAdminAgentBody }>({
      query: ({ agentId, body }) => updateAdminAgentRequest(agentId, body),
      transformResponse: (response: { agent: AdminAgentDTO }) => response.agent,
      invalidatesTags: [A.ACCOUNTS_TAG, A.AGENT_TAG, E.DIRECTORY_TAG],
    }),
  }),
})

export const {
  useGetAdminAccountsQuery,
  useUpdateAdminAccountMutation,
  useDeleteAdminAccountMutation,
  useGetAdminAgentQuery,
  useUpdateAdminAgentMutation,
} = adminApi
