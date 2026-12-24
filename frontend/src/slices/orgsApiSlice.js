import { apiSlice } from "./apiSlice";
import { ORGS_URL, WORKSPACE_URL, INVITES_URL } from "../constants";

export const orgsApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    createOrg: builder.mutation({
      query: (data) => ({
        url: ORGS_URL,
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["Workspace"],
    }),
    getOrgs: builder.query({
      query: () => ({ url: ORGS_URL }),
      providesTags: ["Organizations"],
      keepUnusedDataFor: 30,
    }),
    updateOrg: builder.mutation({
      query: ({ orgId, ...data }) => ({
        url: `${ORGS_URL}/${orgId}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: ["Organizations"],
    }),
    getWorkspaceMe: builder.query({
      query: () => ({ url: `${WORKSPACE_URL}/me` }),
      providesTags: ["Workspace"],
      keepUnusedDataFor: 30,
    }),
    acceptInvite: builder.mutation({
      query: (token) => ({
        url: `${INVITES_URL}/${token}/accept`,
        method: "POST",
      }),
      invalidatesTags: ["Workspace"],
    }),
  }),
});

export const {
  useCreateOrgMutation,
  useGetOrgsQuery,
  useUpdateOrgMutation,
  useGetWorkspaceMeQuery,
  useAcceptInviteMutation,
} = orgsApiSlice;
