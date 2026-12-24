import { apiSlice } from "./apiSlice";
import { WORKSPACE_URL } from "../constants";

export const workspaceApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getWorkspaceOrg: builder.query({
      query: () => ({ url: `${WORKSPACE_URL}/org` }),
      providesTags: ["Workspace"],
      keepUnusedDataFor: 30,
    }),
    updateWorkspaceOrg: builder.mutation({
      query: (data) => ({
        url: `${WORKSPACE_URL}/org`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: ["Workspace"],
    }),
    getWorkspaceOverview: builder.query({
      query: () => ({ url: `${WORKSPACE_URL}/overview` }),
      providesTags: ["Workspace", "WorkspaceOrders", "WorkspaceMedicines"],
      keepUnusedDataFor: 30,
    }),
    getWorkspaceMedicines: builder.query({
      query: () => ({ url: `${WORKSPACE_URL}/medicines` }),
      providesTags: ["WorkspaceMedicines"],
      keepUnusedDataFor: 30,
    }),
    getWorkspaceMedicineDetails: builder.query({
      query: (medId) => ({ url: `${WORKSPACE_URL}/medicines/${medId}` }),
      providesTags: (result, error, id) => [{ type: "WorkspaceMedicines", id }],
      keepUnusedDataFor: 30,
    }),
    createWorkspaceMedicine: builder.mutation({
      query: (data) => ({
        url: `${WORKSPACE_URL}/medicines`,
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["WorkspaceMedicines", "Workspace", "Billing"],
    }),
    updateWorkspaceMedicine: builder.mutation({
      query: ({ medId, ...data }) => ({
        url: `${WORKSPACE_URL}/medicines/${medId}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: ["WorkspaceMedicines", "Workspace"],
    }),
    deleteWorkspaceMedicine: builder.mutation({
      query: (medId) => ({
        url: `${WORKSPACE_URL}/medicines/${medId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["WorkspaceMedicines", "Workspace", "Billing"],
    }),
    getWorkspaceOrders: builder.query({
      query: () => ({ url: `${WORKSPACE_URL}/orders` }),
      providesTags: ["WorkspaceOrders"],
      keepUnusedDataFor: 30,
    }),
    getWorkspaceOrderDetails: builder.query({
      query: (orderId) => ({ url: `${WORKSPACE_URL}/orders/${orderId}` }),
      providesTags: (result, error, id) => [{ type: "WorkspaceOrders", id }],
      keepUnusedDataFor: 30,
    }),
    deliverWorkspaceOrder: builder.mutation({
      query: (orderId) => ({
        url: `${WORKSPACE_URL}/orders/${orderId}/deliver`,
        method: "PUT",
      }),
      invalidatesTags: ["WorkspaceOrders", "Workspace"],
    }),
    getWorkspaceStaff: builder.query({
      query: () => ({ url: `${WORKSPACE_URL}/staff` }),
      providesTags: ["WorkspaceStaff"],
      keepUnusedDataFor: 30,
    }),
    inviteStaff: builder.mutation({
      query: (data) => ({
        url: `${WORKSPACE_URL}/staff`,
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["WorkspaceStaff", "Billing"],
    }),
    removeStaff: builder.mutation({
      query: (membershipId) => ({
        url: `${WORKSPACE_URL}/staff/${membershipId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["WorkspaceStaff", "Billing"],
    }),
    getBilling: builder.query({
      query: () => ({ url: `${WORKSPACE_URL}/billing` }),
      providesTags: ["Billing", "Workspace"],
      keepUnusedDataFor: 30,
    }),
    renewBilling: builder.mutation({
      query: () => ({
        url: `${WORKSPACE_URL}/billing/renew`,
        method: "POST",
      }),
    }),
  }),
});

export const {
  useGetWorkspaceOrgQuery,
  useUpdateWorkspaceOrgMutation,
  useGetWorkspaceOverviewQuery,
  useGetWorkspaceMedicinesQuery,
  useGetWorkspaceMedicineDetailsQuery,
  useCreateWorkspaceMedicineMutation,
  useUpdateWorkspaceMedicineMutation,
  useDeleteWorkspaceMedicineMutation,
  useGetWorkspaceOrdersQuery,
  useGetWorkspaceOrderDetailsQuery,
  useDeliverWorkspaceOrderMutation,
  useGetWorkspaceStaffQuery,
  useInviteStaffMutation,
  useRemoveStaffMutation,
  useGetBillingQuery,
  useRenewBillingMutation,
} = workspaceApiSlice;
