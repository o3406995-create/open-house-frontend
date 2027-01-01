import { apiClient } from "./client"
import type { ContactRequest, ContactResponse } from "./types"

export const contactApi = {
  // Sends a message to the owner of the site. Nobody has to be signed in.
  send: (payload: ContactRequest): Promise<ContactResponse> =>
    apiClient.post<ContactResponse>("/contact", payload),
}
