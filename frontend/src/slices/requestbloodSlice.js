import { apiSlice } from "./apiSlice";
import { REQUESTS_URL } from "../constants";

export const requestbloodApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    createRequest: builder.mutation({
      query: (request) => ({
        url: REQUESTS_URL,
        method: "POST",
        body: request,
      }),
      invalidatesTags: ["Requests"],
    }),
    donorNumber: builder.mutation({
      query: (data) => ({
        url: `${REQUESTS_URL}/available`,
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["Requests"],
    }),
    getRequestDetails: builder.query({
      query: (id) => ({
        url: `${REQUESTS_URL}/${id}`,
      }),
      providesTags: (result, error, id) => [{ type: "Requests", id }],
      keepUnusedDataFor: 30,
    }),
    getMyRequests: builder.query({
      query: () => ({
        url: `${REQUESTS_URL}/mine`,
      }),
      providesTags: ["Requests"],
      keepUnusedDataFor: 30,
    }),
    getRequests: builder.query({
      query: () => ({
        url: REQUESTS_URL,
      }),
      providesTags: ["Requests"],
      keepUnusedDataFor: 30,
    }),
    approveRequest: builder.mutation({
      query: (requestId) => ({
        url: `${REQUESTS_URL}/${requestId}/approve`,
        method: "PUT",
      }),
      invalidatesTags: (result, error, requestId) => [
        "Requests",
        { type: "Requests", id: requestId },
      ],
    }),
  }),
});

export const {
  useCreateRequestMutation,
  useGetRequestDetailsQuery,
  useGetMyRequestsQuery,
  useGetRequestsQuery,
  useApproveRequestMutation,
  useDonorNumberMutation,
} = requestbloodApiSlice;
