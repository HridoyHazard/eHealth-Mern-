import crypto from "crypto";
import asyncHandler from "../middleware/asyncHandler.js";
import Membership from "../models/membershipModel.js";
import Organization from "../models/orgModel.js";
import { PLANS, addDays } from "../config/plans.js";
import SendEmailUtility from "../utils/sendEmailUtility.js";

const EMAIL_RE = /^\S+@\S+\.\S+$/;
const CLIENT_URL = () =>
  (process.env.CLIENT_URL || "http://localhost:3000").replace(/\/$/, "");

function seatFilter(orgId, now = new Date(), extra = {}) {
  return {
    org: orgId,
    ...extra,
    $or: [
      { status: "active" },
      { status: "invited", inviteExpiresAt: { $gt: now } },
    ],
  };
}

const listStaff = asyncHandler(async (req, res) => {
  const memberships = await Membership.find({ org: req.org._id })
    .populate("user", "name email")
    .sort({ createdAt: 1 });
  res.json(memberships);
});

const inviteStaff = asyncHandler(async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  if (!EMAIL_RE.test(email)) {
    res.status(400);
    throw new Error("Please provide a valid email address");
  }

  const now = new Date();
  const existing = await Membership.findOne(
    seatFilter(req.org._id, now, { email })
  );
  if (existing) {
    res.status(400);
    throw new Error("This email is already a member or invited");
  }

  const limit = PLANS[req.org.plan].maxStaff;
  const seats = await Membership.countDocuments(seatFilter(req.org._id, now));
  if (seats >= limit) {
    res.status(400);
    throw new Error(`Your ${req.org.plan} plan allows up to ${limit} staff seats`);
  }

  // Replace any expired invite for this email so the (org,email) index stays free.
  await Membership.deleteOne({
    org: req.org._id,
    email,
    status: "invited",
    inviteExpiresAt: { $lte: now },
  });

  const token = crypto.randomBytes(32).toString("hex");
  await Membership.create({
    org: req.org._id,
    role: "staff",
    status: "invited",
    email,
    inviteToken: token,
    inviteExpiresAt: addDays(now, 7),
  });

  const inviteUrl = `${CLIENT_URL()}/workspace/invite/${token}`;
  await SendEmailUtility(
    email,
    `<p>You have been invited to join ${req.org.name} on eHealth.</p>
     <p><a href="${inviteUrl}">Accept your invitation</a> (valid for 7 days).</p>`,
    `You're invited to join ${req.org.name} on eHealth`
  );

  const devLink =
    process.env.NODE_ENV !== "production" && !process.env.EMAIL_HOST
      ? { inviteUrl }
      : {};
  res.status(201).json({ message: "Invitation sent", ...devLink });
});

const removeStaff = asyncHandler(async (req, res) => {
  const membership = await Membership.findOne({
    _id: req.params.membershipId,
    org: req.org._id,
  });
  if (!membership) {
    res.status(404);
    throw new Error("Member not found");
  }
  if (membership.role === "owner") {
    res.status(400);
    throw new Error("The owner cannot be removed");
  }
  await Membership.deleteOne({ _id: membership._id });
  res.json({ message: "Member removed" });
});

const acceptInvite = asyncHandler(async (req, res) => {
  const membership = await Membership.findOne({
    inviteToken: req.params.token,
    status: "invited",
  });
  if (!membership) {
    res.status(400);
    throw new Error("This invite is invalid or has already been used");
  }
  if (!membership.inviteExpiresAt || membership.inviteExpiresAt <= new Date()) {
    res.status(400);
    throw new Error("This invite has expired");
  }
  if (membership.email !== String(req.user.email || "").toLowerCase()) {
    res.status(403);
    throw new Error("This invite belongs to a different account");
  }

  const org = await Organization.findById(membership.org);
  if (!org) {
    res.status(400);
    throw new Error("This invite is invalid or has already been used");
  }
  if (org.status === "suspended") {
    res.status(403);
    throw new Error("Organization is suspended");
  }

  const existing = await Membership.findOne({
    org: org._id,
    user: req.user._id,
  });
  if (existing) {
    await Membership.deleteOne({ _id: membership._id });
    res.status(400);
    throw new Error("You are already a member of this organization");
  }

  const limit = PLANS[org.plan].maxStaff;
  const otherSeats = await Membership.countDocuments(
    seatFilter(org._id, new Date(), { _id: { $ne: membership._id } })
  );
  if (otherSeats >= limit) {
    res.status(400);
    throw new Error(`This organization is full (${limit} staff seats)`);
  }

  await Membership.updateOne(
    { _id: membership._id },
    {
      $set: { user: req.user._id, status: "active" },
      $unset: { inviteToken: "", inviteExpiresAt: "" },
    }
  );
  const updated = await Membership.findById(membership._id);
  res.json({ message: "Invitation accepted", membership: updated });
});

export { listStaff, inviteStaff, removeStaff, acceptInvite };
