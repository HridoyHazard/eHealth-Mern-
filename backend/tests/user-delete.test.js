import { describe, it, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import app from "../app.js";
import { connectTestDb, clearTestDb, createUser, closeTestDb, agentAs } from "./helpers.js";
import Organization from "../models/orgModel.js";
import Membership from "../models/membershipModel.js";
import User from "../models/userModel.js";
import { addDays } from "../config/plans.js";

describe("deleting users with pharmacy memberships", () => {
  let admin, owner, staff, org, adminAgent, ownerAgent, staffAgent;

  before(connectTestDb);
  after(closeTestDb);
  beforeEach(async () => {
    await clearTestDb();
    admin = await createUser({ email: "admin@test.com", isAdmin: true });
    owner = await createUser({ email: "owner@test.com" });
    staff = await createUser({ email: "staff@test.com" });
    org = await Organization.create({
      name: "Org", slug: "org", owner: owner._id, status: "active",
      plan: "basic", subscriptionStatus: "active", currentPeriodEnd: addDays(new Date(), 30),
    });
    await Membership.create({ org: org._id, user: owner._id, role: "owner", status: "active", email: owner.email });
    await Membership.create({ org: org._id, user: staff._id, role: "staff", status: "active", email: staff.email });
    adminAgent = agentAs(app, admin);
    ownerAgent = agentAs(app, owner);
    staffAgent = agentAs(app, staff);
  });

  it("blocks deleting a user who owns an organization", async () => {
    const res = await adminAgent.delete(`/api/users/${owner._id}`);
    assert.equal(res.status, 400);
    assert.match(res.body.message, /owns a pharmacy/i);
    assert.ok(await User.findById(owner._id));
    assert.ok(await Organization.findById(org._id));
  });

  it("removes staff memberships when deleting a staff user", async () => {
    const res = await adminAgent.delete(`/api/users/${staff._id}`);
    assert.equal(res.status, 200);
    assert.equal(await Membership.countDocuments({ user: staff._id }), 0);
    assert.equal(await Membership.countDocuments({ org: org._id, role: "staff" }), 0);
  });
});
