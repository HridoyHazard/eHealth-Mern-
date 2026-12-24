import asyncHandler from "../middleware/asyncHandler.js";
import Organization from "../models/orgModel.js";
import Membership from "../models/membershipModel.js";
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

export { createOrg, getWorkspaceMe };
