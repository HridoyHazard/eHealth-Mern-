import { describe, it, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import app from "../app.js";
import { connectTestDb, clearTestDb, createUser, closeTestDb, agentAs } from "./helpers.js";
import Organization from "../models/orgModel.js";
import Membership from "../models/membershipModel.js";
import Medicine from "../models/medModel.js";
import { addDays } from "../config/plans.js";

describe("platform org administration", () => {
  let admin, owner, pendingOrg, ownerAgent, adminAgent;

  before(connectTestDb);
  after(closeTestDb);
  beforeEach(async () => {
    await clearTestDb();
    admin = await createUser({ email: "admin@test.com", isAdmin: true });
    owner = await createUser({ email: "owner@test.com" });
    pendingOrg = await Organization.create({
      name: "Pending Pharmacy", slug: "pending-pharmacy", owner: owner._id,
      status: "pending", plan: "trial", subscriptionStatus: "trialing",
    });
    await Membership.create({ org: pendingOrg._id, user: owner._id, role: "owner", status: "active", email: owner.email });
    await Medicine.create({
      name: "M", brand: "B", category: "C", description: "D", image: "/i.jpg",
      price: 10, countInStock: 5, user: owner._id, org: pendingOrg._id,
    });
    ownerAgent = agentAs(app, owner);
    adminAgent = agentAs(app, admin);
  });

  it("only platform admin can list orgs and counts are included", async () => {
    assert.equal((await ownerAgent.get("/api/orgs")).status, 403);
    const res = await adminAgent.get("/api/orgs");
    assert.equal(res.status, 200);
    assert.equal(res.body.length, 1);
    assert.equal(res.body[0].medicinesCount, 1);
    assert.equal(res.body[0].ordersCount, 0);
  });

  it("approval starts the 14-day trial; suspend blocks workspace; reactivate restores", async () => {
    const approve = await adminAgent.put(`/api/orgs/${pendingOrg._id}`).send({ action: "approve" });
    assert.equal(approve.status, 200);
    assert.equal(approve.body.status, "active");
    assert.equal(approve.body.plan, "trial");
    assert.equal(approve.body.subscriptionStatus, "trialing");
    const trialEnd = new Date(approve.body.trialEndsAt).getTime();
    assert.ok(Math.abs(trialEnd - addDays(new Date(), 14).getTime()) < 5000);

    const again = await adminAgent.put(`/api/orgs/${pendingOrg._id}`).send({ action: "approve" });
    assert.equal(again.status, 400);

    await adminAgent.put(`/api/orgs/${pendingOrg._id}`).send({ action: "suspend" });
    assert.equal((await ownerAgent.get("/api/workspace/org")).status, 403);

    await adminAgent.put(`/api/orgs/${pendingOrg._id}`).send({ action: "reactivate" });
    assert.equal((await ownerAgent.get("/api/workspace/org")).status, 200);
  });

  it("admin can manually set plan and dates and invalid values are rejected", async () => {
    const end = addDays(new Date(), 45).toISOString();
    const res = await adminAgent.put(`/api/orgs/${pendingOrg._id}`).send({
      plan: "basic", subscriptionStatus: "active", currentPeriodEnd: end,
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.plan, "basic");
    assert.equal(res.body.subscriptionStatus, "active");
    assert.equal(new Date(res.body.currentPeriodEnd).toISOString(), end);

    assert.equal((await adminAgent.put(`/api/orgs/${pendingOrg._id}`).send({ plan: "gold" })).status, 400);
    assert.equal((await adminAgent.put(`/api/orgs/${pendingOrg._id}`).send({ currentPeriodEnd: "not-a-date" })).status, 400);
    assert.equal((await ownerAgent.put(`/api/orgs/${pendingOrg._id}`).send({ plan: "basic" })).status, 403);
    assert.equal((await adminAgent.put("/api/orgs/507f1f77bcf86cd799439011").send({ action: "suspend" })).status, 404);
  });

  it("an admin-marked expired subscription blocks workspace writes", async () => {
    await adminAgent.put(`/api/orgs/${pendingOrg._id}`).send({ action: "approve" });
    await adminAgent.put(`/api/orgs/${pendingOrg._id}`).send({ subscriptionStatus: "expired" });
    const res = await ownerAgent.post("/api/workspace/medicines").send({
      name: "N", brand: "B", category: "C", description: "D", image: "/i.jpg", price: 1, countInStock: 1,
    });
    assert.equal(res.status, 402);
  });
});
