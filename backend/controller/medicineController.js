import asyncHandler from "../middleware/asyncHandler.js";
import Medicine from "../models/medModel.js";
import Organization from "../models/orgModel.js";
import { isOrgActive, isExpired } from "../config/plans.js";
import escapeRegExp from "../utils/escapeRegExp.js";

// @desc    Fetch medicines from active, unexpired pharmacies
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

  const orgs = (await Organization.find({ status: "active" })).filter(
    (o) => !isExpired(o)
  );
  let allowed = orgs;
  if (req.query.org) {
    const slug = String(req.query.org).toLowerCase();
    allowed = orgs.filter((o) => o.slug === slug);
  }
  filter.org = { $in: allowed.map((o) => o._id) };

  const sortMap = {
    priceAsc: { price: 1 },
    priceDesc: { price: -1 },
    rating: { rating: -1 },
    newest: { createdAt: -1 },
  };
  const sort = sortMap[req.query.sort] || { createdAt: -1 };

  const meds = await Medicine.find(filter)
    .populate("org", "name slug contact")
    .sort(sort);
  res.json(meds);
});

// @desc    Fetch single medicine from an active pharmacy
// @route   GET /api/meds/:id
// @access  Public
const getMedicineById = asyncHandler(async (req, res) => {
  const med = await Medicine.findById(req.params.id).populate(
    "org",
    "name slug contact status plan trialEndsAt currentPeriodEnd"
  );

  if (med && med.org && isOrgActive(med.org)) {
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
  const org = await Organization.findById(med.org);
  if (!org || !isOrgActive(org)) {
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
