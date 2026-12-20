import asyncHandler from "../middleware/asyncHandler.js";
import Appointment from "../models/appointmentModel.js";
import Doctor from "../models/doctorModel.js";

// @desc    Create new appointment
// @route   POST /api/appointments
// @access  Private
const addAppointmentItems = asyncHandler(async (req, res) => {
  const { appointmentItems, address, time } = req.body;

  if (!Array.isArray(appointmentItems) || appointmentItems.length === 0) {
    res.status(400);
    throw new Error("No doctor selected for the appointment");
  }
  if (!time || Number.isNaN(new Date(time).getTime())) {
    res.status(400);
    throw new Error("Please choose a valid appointment date and time");
  }
  if (!address?.address || !address?.contact) {
    res.status(400);
    throw new Error("Patient address and contact are required");
  }

  const desiredTime = new Date(time);
  desiredTime.setSeconds(0, 0);

  if (desiredTime.getTime() < Date.now()) {
    res.status(400);
    throw new Error("Appointment time must be in the future");
  }

  const doctorIds = appointmentItems
    .map((x) => x._id || x.doctor)
    .filter(Boolean);

  // Verify the doctors still exist and build a trusted snapshot.
  const doctors = await Doctor.find({ _id: { $in: doctorIds } });
  if (doctors.length !== doctorIds.length) {
    res.status(404);
    throw new Error("One or more selected doctors no longer exist");
  }

  // Prevent double-booking the same doctor at the same slot.
  const conflict = await Appointment.findOne({
    time: desiredTime,
    "appointmentItems.doctor": { $in: doctorIds },
  });
  if (conflict) {
    res.status(409);
    throw new Error("This time slot is already booked for the selected doctor");
  }

  const doctorMap = new Map(doctors.map((d) => [String(d._id), d]));

  const appointment = new Appointment({
    appointmentItems: doctorIds.map((id) => {
      const d = doctorMap.get(String(id));
      return {
        doctor: d._id,
        name: d.name,
        image: d.image,
        chamber: d.chamber,
        degree: d.degree,
        specialist: d.specialist,
        available: d.available,
      };
    }),
    time: desiredTime,
    user: req.user._id,
    address: {
      address: String(address.address).trim(),
      contact: String(address.contact).trim(),
      ...(address.name ? { name: String(address.name).trim() } : {}),
    },
  });

  const createdAppointment = await appointment.save();
  res.status(201).json(createdAppointment);
});

// @desc    Get logged in user's appointments
// @route   GET /api/appointments/mine
// @access  Private
const getMyAppointments = asyncHandler(async (req, res) => {
  const appointments = await Appointment.find({ user: req.user._id }).sort({
    createdAt: -1,
  });
  res.status(200).json(appointments);
});

// @desc    Get appointment by ID (owner or admin)
// @route   GET /api/appointments/:id
// @access  Private
const getAppointmentById = asyncHandler(async (req, res) => {
  const appointment = await Appointment.findById(req.params.id).populate(
    "user",
    "name email"
  );

  if (!appointment) {
    res.status(404);
    throw new Error("Appointment not found");
  }

  const ownerId = appointment.user?._id || appointment.user;
  if (!req.user.isAdmin && String(ownerId) !== String(req.user._id)) {
    res.status(403);
    throw new Error("Not authorized to view this appointment");
  }

  res.status(200).json(appointment);
});

// @desc    Approve an appointment
// @route   PUT /api/appointments/:id/approve
// @access  Private/Admin
const updateAppointmentToApproved = asyncHandler(async (req, res) => {
  const appointment = await Appointment.findById(req.params.id);

  if (!appointment) {
    res.status(404);
    throw new Error("Appointment not found");
  }

  appointment.isApproved = true;
  appointment.ApprovedAt = Date.now();
  const updatedAppointment = await appointment.save();
  res.json(updatedAppointment);
});

// @desc    Get all appointments
// @route   GET /api/appointments
// @access  Private/Admin
const getAppointments = asyncHandler(async (req, res) => {
  const appointments = await Appointment.find({})
    .populate("user", "name email")
    .sort({ createdAt: -1 });
  res.json(appointments);
});

export {
  addAppointmentItems,
  getMyAppointments,
  getAppointmentById,
  updateAppointmentToApproved,
  getAppointments,
};
