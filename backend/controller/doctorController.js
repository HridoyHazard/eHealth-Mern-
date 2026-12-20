import asyncHandler from "../middleware/asyncHandler.js";
import Doctor from "../models/doctorModel.js";
import escapeRegExp from "../utils/escapeRegExp.js";

// @desc    Fetch all doctors (optional ?keyword=)
// @route   GET /api/doctors
// @access  Public
const getDoctors = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.keyword) {
    const rx = new RegExp(escapeRegExp(req.query.keyword.trim()), "i");
    filter.$or = [{ name: rx }, { specialist: rx }, { chamber: rx }];
  }
  const doctors = await Doctor.find(filter).sort({ name: 1 });
  res.json(doctors);
});

// @desc    Fetch single doctor
// @route   GET /api/doctors/:id
// @access  Public
const getDoctorById = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findById(req.params.id);

  if (doctor) {
    return res.json(doctor);
  }
  res.status(404);
  throw new Error("Doctor not found");
});

// @desc    Create a doctor
// @route   POST /api/doctors
// @access  Private/Admin
const createDoctor = asyncHandler(async (req, res) => {
  const doctor = new Doctor({
    name: "Sample doctor",
    user: req.user._id,
    image: "/images/nazmul.jpg",
    degree: "MBBS",
    specialist: "General Physician",
    chamber: "Sample chamber",
    tag: "mount",
    available: "5pm-9pm",
  });

  const createdDoctor = await doctor.save();
  res.status(201).json(createdDoctor);
});

// @desc    Update a doctor
// @route   PUT /api/doctors/:id
// @access  Private/Admin
const updateDoctor = asyncHandler(async (req, res) => {
  const { name, image, degree, specialist, chamber, tag, available } = req.body;

  const doctor = await Doctor.findById(req.params.id);
  if (!doctor) {
    res.status(404);
    throw new Error("Doctor not found");
  }

  if (name !== undefined) doctor.name = name;
  if (image !== undefined) doctor.image = image;
  if (degree !== undefined) doctor.degree = degree;
  if (specialist !== undefined) doctor.specialist = specialist;
  if (chamber !== undefined) doctor.chamber = chamber;
  if (tag !== undefined) doctor.tag = tag;
  if (available !== undefined) doctor.available = available;

  const updatedDoctor = await doctor.save();
  res.json(updatedDoctor);
});

// @desc    Delete a doctor
// @route   DELETE /api/doctors/:id
// @access  Private/Admin
const deleteDoctor = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findById(req.params.id);
  if (!doctor) {
    res.status(404);
    throw new Error("Doctor not found");
  }
  await Doctor.deleteOne({ _id: doctor._id });
  res.json({ message: "Doctor removed" });
});

export { getDoctors, getDoctorById, createDoctor, deleteDoctor, updateDoctor };
