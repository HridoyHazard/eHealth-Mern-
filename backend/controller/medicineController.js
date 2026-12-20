import asyncHandler from "../middleware/asyncHandler.js";
import Medicine from "../models/medModel.js";
import escapeRegExp from "../utils/escapeRegExp.js";

// @desc    Fetch all medicines (optional ?keyword=&category=&sort=)
// @route   GET /api/meds
// @access  Public
const getMedicines = asyncHandler(async (req, res) => {
  const filter = {};

  if (req.query.keyword) {
    const rx = new RegExp(escapeRegExp(req.query.keyword.trim()), "i");
    filter.$or = [{ name: rx }, { brand: rx }, { category: rx }];
  }
  if (req.query.category && req.query.category !== "All") {
    filter.category = req.query.category;
  }

  const sortMap = {
    priceAsc: { price: 1 },
    priceDesc: { price: -1 },
    rating: { rating: -1 },
    newest: { createdAt: -1 },
  };
  const sort = sortMap[req.query.sort] || { createdAt: -1 };

  const meds = await Medicine.find(filter).sort(sort);
  res.json(meds);
});

// @desc    Fetch single medicine
// @route   GET /api/meds/:id
// @access  Public
const getMedicineById = asyncHandler(async (req, res) => {
  const med = await Medicine.findById(req.params.id);

  if (med) {
    return res.json(med);
  }
  res.status(404);
  throw new Error("Medicine not found");
});

// @desc    Create a medicine
// @route   POST /api/meds
// @access  Private/Admin
const createMedicine = asyncHandler(async (req, res) => {
  const med = new Medicine({
    name: "Sample medicine",
    price: 0,
    user: req.user._id,
    image: "/images/para.jpg",
    brand: "Sample brand",
    category: "General",
    countInStock: 0,
    numReviews: 0,
    description: "Sample description",
  });

  const createdMedicine = await med.save();
  res.status(201).json(createdMedicine);
});

// @desc    Update a medicine
// @route   PUT /api/meds/:id
// @access  Private/Admin
const updateMedicine = asyncHandler(async (req, res) => {
  const { name, price, description, image, brand, category, countInStock } =
    req.body;

  const med = await Medicine.findById(req.params.id);

  if (!med) {
    res.status(404);
    throw new Error("Medicine not found");
  }

  if (name !== undefined) med.name = name;
  if (price !== undefined) med.price = Math.max(0, Number(price) || 0);
  if (description !== undefined) med.description = description;
  if (image !== undefined) med.image = image;
  if (brand !== undefined) med.brand = brand;
  if (category !== undefined) med.category = category;
  if (countInStock !== undefined) {
    med.countInStock = Math.max(0, Math.floor(Number(countInStock) || 0));
  }

  const updatedMedicine = await med.save();
  res.json(updatedMedicine);
});

// @desc    Delete a medicine
// @route   DELETE /api/meds/:id
// @access  Private/Admin
const deleteMedicine = asyncHandler(async (req, res) => {
  const med = await Medicine.findById(req.params.id);

  if (!med) {
    res.status(404);
    throw new Error("Medicine not found");
  }

  await Medicine.deleteOne({ _id: med._id });
  res.json({ message: "Medicine removed" });
});

// @desc    Create new review
// @route   POST /api/meds/:id/reviews
// @access  Private
const createMedicineReview = asyncHandler(async (req, res) => {
  const rating = Number(req.body.rating);
  const comment = String(req.body.comment || "").trim();

  if (!rating || rating < 1 || rating > 5) {
    res.status(400);
    throw new Error("Rating must be between 1 and 5");
  }
  if (!comment) {
    res.status(400);
    throw new Error("Review comment is required");
  }

  const med = await Medicine.findById(req.params.id);
  if (!med) {
    res.status(404);
    throw new Error("Medicine not found");
  }

  const alreadyReviewed = med.reviews.find(
    (r) => r.user.toString() === req.user._id.toString()
  );
  if (alreadyReviewed) {
    res.status(400);
    throw new Error("You have already reviewed this medicine");
  }

  med.reviews.push({
    name: req.user.name,
    rating,
    comment,
    user: req.user._id,
  });

  med.numReviews = med.reviews.length;
  med.rating =
    med.reviews.reduce((acc, item) => item.rating + acc, 0) /
    med.reviews.length;

  await med.save();
  res.status(201).json({ message: "Review added" });
});

export {
  getMedicines,
  getMedicineById,
  createMedicine,
  updateMedicine,
  deleteMedicine,
  createMedicineReview,
};
