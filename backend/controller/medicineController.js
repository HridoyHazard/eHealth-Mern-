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

export { getMedicines, getMedicineById, createMedicineReview };
