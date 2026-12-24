import Membership from "../models/membershipModel.js";

export async function membershipsSummary(userId) {
  const memberships = await Membership.find({
    user: userId,
    status: "active",
  }).populate("org");
  return memberships
    .filter((m) => m.org)
    .map((m) => ({
      orgId: m.org._id,
      orgName: m.org.name,
      orgSlug: m.org.slug,
      role: m.role,
      orgStatus: m.org.status,
      plan: m.org.plan,
      subscriptionStatus: m.org.subscriptionStatus,
    }));
}
