import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { BASE_URL } from "../constants.js";

const rawBaseQuery = fetchBaseQuery({
  baseUrl: BASE_URL,
  credentials: "include",
  prepareHeaders: (headers) => {
    const orgId = localStorage.getItem("workspaceOrg");
    if (orgId) headers.set("X-Org-Id", orgId);
    return headers;
  },
});

const baseQuery = rawBaseQuery;

export const apiSlice = createApi({
  baseQuery,
  tagTypes: [
    "Medicines",
    "Doctors",
    "Bloods",
    "Orders",
    "Appointments",
    "Requests",
    "Users",
    "Organizations",
    "Workspace",
    "WorkspaceMedicines",
    "WorkspaceOrders",
    "WorkspaceStaff",
    "Billing",
  ],
  endpoints: (builder) => ({}),
});
