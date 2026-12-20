import { MEDICINE_URL } from "../constants";
import { apiSlice } from "./apiSlice";

export const medsApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getMedicines: builder.query({
      query: (params = {}) => ({
        url: MEDICINE_URL,
        params,
      }),
      providesTags: ["Medicines"],
      keepUnusedDataFor: 60,
    }),
    getMedicineDetails: builder.query({
      query: (medId) => ({
        url: `${MEDICINE_URL}/${medId}`,
      }),
      providesTags: (result, error, id) => [{ type: "Medicines", id }],
      keepUnusedDataFor: 60,
    }),
    createMedicine: builder.mutation({
      query: () => ({
        url: MEDICINE_URL,
        method: "POST",
      }),
      invalidatesTags: ["Medicines"],
    }),
    updateMedicine: builder.mutation({
      query: (data) => ({
        url: `${MEDICINE_URL}/${data.medId}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: ["Medicines"],
    }),
    deleteMedicine: builder.mutation({
      query: (medId) => ({
        url: `${MEDICINE_URL}/${medId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Medicines"],
    }),
    createReview: builder.mutation({
      query: (data) => ({
        url: `${MEDICINE_URL}/${data.medId}/reviews`,
        method: "POST",
        body: data,
      }),
      invalidatesTags: (result, error, arg) => [
        "Medicines",
        { type: "Medicines", id: arg.medId },
      ],
    }),
  }),
});

export const {
  useGetMedicinesQuery,
  useGetMedicineDetailsQuery,
  useCreateMedicineMutation,
  useUpdateMedicineMutation,
  useDeleteMedicineMutation,
  useCreateReviewMutation,
} = medsApiSlice;
