import { apiSlice } from "./apiSlice";
import { APPOINTMENTS_URL } from "../constants";

export const appointmentsApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    createAppointment: builder.mutation({
      query: (appointment) => ({
        url: APPOINTMENTS_URL,
        method: "POST",
        body: appointment,
      }),
      invalidatesTags: ["Appointments"],
    }),
    getAppointmentDetails: builder.query({
      query: (id) => ({
        url: `${APPOINTMENTS_URL}/${id}`,
      }),
      providesTags: (result, error, id) => [{ type: "Appointments", id }],
      keepUnusedDataFor: 30,
    }),
    getMyAppointments: builder.query({
      query: () => ({
        url: `${APPOINTMENTS_URL}/mine`,
      }),
      providesTags: ["Appointments"],
      keepUnusedDataFor: 30,
    }),
    getAppointments: builder.query({
      query: () => ({
        url: APPOINTMENTS_URL,
      }),
      providesTags: ["Appointments"],
      keepUnusedDataFor: 30,
    }),
    approveAppointment: builder.mutation({
      query: (appointmentId) => ({
        url: `${APPOINTMENTS_URL}/${appointmentId}/approve`,
        method: "PUT",
      }),
      invalidatesTags: (result, error, appointmentId) => [
        "Appointments",
        { type: "Appointments", id: appointmentId },
      ],
    }),
  }),
});

export const {
  useCreateAppointmentMutation,
  useGetAppointmentDetailsQuery,
  useGetMyAppointmentsQuery,
  useGetAppointmentsQuery,
  useApproveAppointmentMutation,
} = appointmentsApiSlice;
