import asyncHandler from "../middleware/asyncHandler.js";
import Organization from "../models/orgModel.js";
import Membership from "../models/membershipModel.js";
import Medicine from "../models/medModel.js";
import Order from "../models/orderModel.js";
import { PLANS, addDays } from "../config/plans.js";
import { membershipsSummary } from "../utils/memberships.js";

const slugify = (name) =>
  String(name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "pharmacy";

async function uniqueSlug(base) {
  let slug = base;
  let i = 2;
  while (await Organization.exists({ slug })) {
    slug = `${base}-${i}`;
    i += 1;
  }
  return slug;
}

// @desc    Create a pharmacy organization (pending approval)
// @route   POST /api/orgs
// @access  Private
const createOrg = asyncHandler(async (req, res) => {
  const name = String(req.body.name || "").trim();
  if (!name) {
    res.status(400);
    throw new Error("Pharmacy name is required");
  }

  const contact = req.body.contact || {};
  const org = await Organization.create({
    name,
    slug: await uniqueSlug(slugify(name)),
    owner: req.user._id,
    contact: {
      phone: String(contact.phone || "").trim(),
      address: String(contact.address || "").trim(),
      city: String(contact.city || "").trim(),
    },
  });

  const membership = await Membership.create({
    org: org._id,
    user: req.user._id,
    role: "owner",
    status: "active",
    email: req.user.email,
  });

  res.status(201).json({ organization: org, membership });
});

// @desc    Current user's active memberships
// @route   GET /api/workspace/me
// @access  Private
const getWorkspaceMe = asyncHandler(async (req, res) => {
  res.json(await membershipsSummary(req.user._id));
});

// @desc    List all organizations (platform admin)
// @route   GET /api/orgs
// @access  Private/Admin
const getOrgs = asyncHandler(async (req, res) => {
  const orgs = await Organization.find({})
    .populate("owner", "name email")
    .sort({ createdAt: -1 });
  const result = await Promise.all(
    orgs.map(async (org) => ({
      ...org.toObject(),
      medicinesCount: await Medicine.countDocuments({ org: org._id }),
      ordersCount: await Order.countDocuments({ org: org._id }),
    }))
  );
  res.json(result);
});

// @desc    Approve/suspend/reactivate an org or edit its plan and dates
// @route   PUT /api/orgs/:id
// @access  Private/Admin
const updateOrg = asyncHandler(async (req, res) => {
  const org = await Organization.findById(req.params.id);
  if (!org) {
    res.status(404);
    throw new Error("Organization not found");
  }

  const { action, plan, subscriptionStatus, trialEndsAt, currentPeriodEnd } =
    req.body || {};

  if (action === "approve") {
    if (org.status !== "pending") {
      res.status(400);
      throw new Error("Only pending organizations can be approved");
    }
    org.status = "active";
    org.plan = "trial";
    org.subscriptionStatus = "trialing";
    org.trialEndsAt = addDays(new Date(), PLANS.trial.durationDays);
  } else if (action === "suspend") {
    org.status = "suspended";
  } else if (action === "reactivate") {
    org.status = "active";
  } else if (action !== undefined) {
    res.status(400);
    throw new Error("Unknown action");
  }

  if (plan !== undefined) {
    if (!Object.keys(PLANS).includes(plan)) {
      res.status(400);
      throw new Error("Invalid plan");
    }
    org.plan = plan;
  }
  if (subscriptionStatus !== undefined) {
    if (!["trialing", "active", "expired"].includes(subscriptionStatus)) {
      res.status(400);
      throw new Error("Invalid subscription status");
    }
    org.subscriptionStatus = subscriptionStatus;
  }
  for (const [key, value] of [
    ["trialEndsAt", trialEndsAt],
    ["currentPeriodEnd", currentPeriodEnd],
  ]) {
    if (value !== undefined) {
      const date = new Date(value);
      if (Number.isNaN(date.getTime())) {
        res.status(400);
        throw new Error("Invalid date");
      }
      org[key] = date;
    }
  }

  await org.save();
  res.json(org);
});

export { createOrg, getWorkspaceMe, getOrgs, updateOrg };
