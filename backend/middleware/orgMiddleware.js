import mongoose from "mongoose";
import Membership from "../models/membershipModel.js";
import Organization from "../models/orgModel.js";
import { isExpired } from "../config/plans.js";

function fail(res, status, message) {
  res.status(status);
  throw new Error(message);
}

async function resolveOrgAccess(req, { roles = ["owner", "staff"], allowPending = false } = {}) {
  const header = req.headers["x-org-id"];
  let membership = null;

  if (header) {
    if (!mongoose.isValidObjectId(header)) {
      fail(req.res, 403, "Not a member of this organization");
    }
    membership = await Membership.findOne({
      user: req.user._id,
      org: header,
      status: "active",
    });
    if (!membership) {
      fail(req.res, 403, "Not a member of this organization");
    }
  } else {
    const memberships = await Membership.find({
      user: req.user._id,
      status: "active",
    });
    if (memberships.length === 0) {
      fail(req.res, 403, "Not a member of any organization");
    }
    if (memberships.length > 1) {
      fail(req.res, 400, "Select an organization with X-Org-Id");
    }
    membership = memberships[0];
  }

  const org = await Organization.findById(membership.org);
  if (!org) {
    fail(req.res, 403, "Not a member of this organization");
  }
  if (!roles.includes(membership.role)) {
    fail(req.res, 403, "Not authorized for this action");
  }
  if (org.status === "suspended") {
    fail(req.res, 403, "Organization is suspended");
  }
  if (org.status === "pending" && (!allowPending || req.method !== "GET")) {
    fail(req.res, 403, "Organization is awaiting approval");
  }

  req.org = org;
  req.membership = membership;
}

export function requireOrgMember({ roles, allowPending = false } = {}) {
  return async (req, res, next) => {
    try {
      await resolveOrgAccess(req, { roles, allowPending });
      next();
    } catch (err) {
      next(err);
    }
  };
}

export function requireActiveSubscription(req, res, next) {
  if (isExpired(req.org)) {
    res.status(402);
    return next(new Error("Subscription expired"));
  }
  next();
}

export async function requireAdminOrOrgMember(req, res, next) {
  if (req.user.isAdmin) return next();
  try {
    await resolveOrgAccess(req, { roles: ["owner", "staff"], allowPending: false });
    if (isExpired(req.org)) {
      res.status(402);
      return next(new Error("Subscription expired"));
    }
    next();
  } catch (err) {
    next(err);
  }
}
