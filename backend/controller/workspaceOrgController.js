import asyncHandler from "../middleware/asyncHandler.js";
import Medicine from "../models/medModel.js";
import Order from "../models/orderModel.js";
import { effectiveEnd, isExpired } from "../config/plans.js";

// @desc    Current org profile + subscription state
// @route   GET /api/workspace/org
// @access  Private (org member; pending org can read)
const getOrg = asyncHandler(async (req, res) => {
  res.json({
    organization: req.org,
    effectiveEnd: effectiveEnd(req.org),
    isExpired: isExpired(req.org),
  });
});

// @desc    Update current org profile
// @route   PUT /api/workspace/org
// @access  Private (owner)
const updateOrg = asyncHandler(async (req, res) => {
  if (req.body.name !== undefined) {
    const name = String(req.body.name).trim();
    if (!name) {
      res.status(400);
      throw new Error("Pharmacy name is required");
    }
    req.org.name = name;
  }
  if (req.body.contact && typeof req.body.contact === "object") {
    const { phone, address, city } = req.body.contact;
    if (phone !== undefined) req.org.contact.phone = String(phone).trim();
    if (address !== undefined) req.org.contact.address = String(address).trim();
    if (city !== undefined) req.org.contact.city = String(city).trim();
  }
  await req.org.save();
  res.json({
    organization: req.org,
    effectiveEnd: effectiveEnd(req.org),
    isExpired: isExpired(req.org),
  });
});

// @desc    Workspace overview counts
// @route   GET /api/workspace/overview
// @access  Private (org member; pending org can read)
const getOverview = asyncHandler(async (req, res) => {
  const [medicines, pendingOrders] = await Promise.all([
    Medicine.countDocuments({ org: req.org._id }),
    Order.countDocuments({ org: req.org._id, isDelivered: false }),
  ]);
  res.json({
    medicines,
    pendingOrders,
    effectiveEnd: effectiveEnd(req.org),
    isExpired: isExpired(req.org),
  });
});

export { getOrg, updateOrg, getOverview };
