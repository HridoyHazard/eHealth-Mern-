import asyncHandler from "../middleware/asyncHandler.js";
import Blood from "../models/bloodModel.js";
import escapeRegExp from "../utils/escapeRegExp.js";

// @desc    Fetch all blood donors (optional ?keyword=&group=)
// @route   GET /api/bloods
// @access  Public
const getBloods = asyncHandler(async (req, res) => {
  const filter = {};

  if (req.query.keyword) {
    const rx = new RegExp(escapeRegExp(req.query.keyword.trim()), "i");
    filter.$or = [{ name: rx }, { group: rx }, { address: rx }];
  }
  if (req.query.group && req.query.group !== "All") {
    filter.group = req.query.group;
  }

  const bloods = await Blood.find(filter).sort({ createdAt: -1 });
  res.json({ bloods });
});

// @desc    Fetch single blood donor
// @route   GET /api/bloods/:id
// @access  Public
const getBloodById = asyncHandler(async (req, res) => {
  const blood = await Blood.findById(req.params.id);

  if (blood) {
    return res.json(blood);
  }
  res.status(404);
  throw new Error("Donor not found");
});

// @desc    Create a blood donor
// @route   POST /api/bloods
// @access  Private/Admin
const createBlood = asyncHandler(async (req, res) => {
  const blood = new Blood({
    name: "Sample donor",
    user: req.user._id,
    image: "/images/hridoy.jpg",
    group: "A+",
    lastdonate: "January",
    age: 25,
    address: "Sample address",
    contact: "01XXXXXXXXX",
  });

  const createdBlood = await blood.save();
  res.status(201).json(createdBlood);
});

// @desc    Update a blood donor
// @route   PUT /api/bloods/:id
// @access  Private/Admin
const updateBlood = asyncHandler(async (req, res) => {
  const { name, image, group, lastdonate, age, address, contact } = req.body;

  const blood = await Blood.findById(req.params.id);
  if (!blood) {
    res.status(404);
    throw new Error("Donor not found");
  }

  if (name !== undefined) blood.name = name;
  if (image !== undefined) blood.image = image;
  if (group !== undefined) blood.group = group;
  if (lastdonate !== undefined) blood.lastdonate = lastdonate;
  if (age !== undefined) blood.age = age;
  if (address !== undefined) blood.address = address;
  if (contact !== undefined) blood.contact = contact;

  const updatedBlood = await blood.save();
  res.json(updatedBlood);
});

// @desc    Delete a blood donor
// @route   DELETE /api/bloods/:id
// @access  Private/Admin
const deleteBlood = asyncHandler(async (req, res) => {
  const blood = await Blood.findById(req.params.id);
  if (!blood) {
    res.status(404);
    throw new Error("Donor not found");
  }
  await Blood.deleteOne({ _id: blood._id });
  res.json({ message: "Donor removed" });
});

export { getBloods, getBloodById, createBlood, updateBlood, deleteBlood };
