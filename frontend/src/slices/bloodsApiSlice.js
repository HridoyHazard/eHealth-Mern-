import { BLOODS_URL } from "../constants";
import { apiSlice } from "./apiSlice";

export const bloodsApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getBloods: builder.query({
      query: (params = {}) => ({
        url: BLOODS_URL,
        params,
      }),
      providesTags: ["Bloods"],
      keepUnusedDataFor: 60,
    }),
    getBloodDetails: builder.query({
      query: (bloodId) => ({
        url: `${BLOODS_URL}/${bloodId}`,
      }),
      providesTags: (result, error, id) => [{ type: "Bloods", id }],
      keepUnusedDataFor: 60,
    }),
    createBlood: builder.mutation({
      query: () => ({
        url: BLOODS_URL,
        method: "POST",
      }),
      invalidatesTags: ["Bloods"],
    }),
    updateBlood: builder.mutation({
      query: (data) => ({
        url: `${BLOODS_URL}/${data.bloodId}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: ["Bloods"],
    }),
    deleteBlood: builder.mutation({
      query: (bloodId) => ({
        url: `${BLOODS_URL}/${bloodId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Bloods"],
    }),
  }),
});

export const {
  useCreateBloodMutation,
  useGetBloodDetailsQuery,
  useGetBloodsQuery,
  useDeleteBloodMutation,
  useUpdateBloodMutation,
} = bloodsApiSlice;
