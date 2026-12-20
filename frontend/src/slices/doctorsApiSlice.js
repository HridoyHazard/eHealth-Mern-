import { DOCTOR_URL } from "../constants";
import { apiSlice } from "./apiSlice";

export const doctorsApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getDoctors: builder.query({
      query: (params = {}) => ({
        url: DOCTOR_URL,
        params,
      }),
      providesTags: ["Doctors"],
      keepUnusedDataFor: 60,
    }),
    getDoctorDetails: builder.query({
      query: (doctorId) => ({
        url: `${DOCTOR_URL}/${doctorId}`,
      }),
      providesTags: (result, error, id) => [{ type: "Doctors", id }],
      keepUnusedDataFor: 60,
    }),
    createDoctor: builder.mutation({
      query: () => ({
        url: DOCTOR_URL,
        method: "POST",
      }),
      invalidatesTags: ["Doctors"],
    }),
    updateDoctor: builder.mutation({
      query: (data) => ({
        url: `${DOCTOR_URL}/${data.doctorId}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: ["Doctors"],
    }),
    deleteDoctor: builder.mutation({
      query: (doctorId) => ({
        url: `${DOCTOR_URL}/${doctorId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Doctors"],
    }),
  }),
});

export const {
  useGetDoctorsQuery,
  useGetDoctorDetailsQuery,
  useCreateDoctorMutation,
  useDeleteDoctorMutation,
  useUpdateDoctorMutation,
} = doctorsApiSlice;
