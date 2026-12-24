import asyncHandler from "../middleware/asyncHandler.js";
import Medicine from "../models/medModel.js";
import { PLANS } from "../config/plans.js";

const listMedicines = asyncHandler(async (req, res) => {
  const meds = await Medicine.find({ org: req.org._id }).sort({ createdAt: -1 });
  res.json(meds);
});

const getMedicine = asyncHandler(async (req, res) => {
  const med = await Medicine.findOne({ _id: req.params.id, org: req.org._id });
  if (!med) {
    res.status(404);
    throw new Error("Medicine not found");
  }
  res.json(med);
});

const createMedicine = asyncHandler(async (req, res) => {
  const { name, image, brand, category, description } = req.body;
  const fields = { name, image, brand, category, description };
  if (Object.values(fields).some((v) => !String(v || "").trim())) {
    res.status(400);
    throw new Error("Please fill in all medicine fields");
  }

  const limit = PLANS[req.org.plan].maxMedicines;
  const count = await Medicine.countDocuments({ org: req.org._id });
  if (count >= limit) {
    res.status(400);
    throw new Error(`Your ${req.org.plan} plan allows up to ${limit} medicines`);
  }

  const med = await Medicine.create({
    org: req.org._id,
    user: req.user._id,
    name: String(name).trim(),
    image,
    brand: String(brand).trim(),
    category: String(category).trim(),
    description: String(description).trim(),
    price: Math.max(0, Number(req.body.price) || 0),
    countInStock: Math.max(0, Math.floor(Number(req.body.countInStock) || 0)),
    numReviews: 0,
    rating: 0,
  });
  res.status(201).json(med);
});

const updateMedicine = asyncHandler(async (req, res) => {
  const med = await Medicine.findOne({ _id: req.params.id, org: req.org._id });
  if (!med) {
    res.status(404);
    throw new Error("Medicine not found");
  }

  const { name, price, description, image, brand, category, countInStock } =
    req.body;
  if (name !== undefined) med.name = name;
  if (price !== undefined) med.price = Math.max(0, Number(price) || 0);
  if (description !== undefined) med.description = description;
  if (image !== undefined) med.image = image;
  if (brand !== undefined) med.brand = brand;
  if (category !== undefined) med.category = category;
  if (countInStock !== undefined) {
    med.countInStock = Math.max(0, Math.floor(Number(countInStock) || 0));
  }

  const updated = await med.save();
  res.json(updated);
});

const deleteMedicine = asyncHandler(async (req, res) => {
  const med = await Medicine.findOne({ _id: req.params.id, org: req.org._id });
  if (!med) {
    res.status(404);
    throw new Error("Medicine not found");
  }
  await Medicine.deleteOne({ _id: med._id });
  res.json({ message: "Medicine removed" });
});

export {
  listMedicines,
  getMedicine,
  createMedicine,
  updateMedicine,
  deleteMedicine,
};
