import { describe, it, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import app from "../app.js";
import { connectTestDb, clearTestDb, createUser, closeTestDb, agentAs } from "./helpers.js";
import Organization from "../models/orgModel.js";
import Membership from "../models/membershipModel.js";
import Medicine from "../models/medModel.js";
import SubscriptionPayment from "../models/subscriptionPaymentModel.js";
import { addDays } from "../config/plans.js";

describe("pharmacy subscription billing", () => {
  let owner, staff, org, ownerAgent, staffAgent;

  before(connectTestDb);
  after(closeTestDb);
  beforeEach(async () => {
    await clearTestDb();
    owner = await createUser({ email: "owner@test.com" });
    staff = await createUser({ email: "staff@test.com" });
    org = await Organization.create({
      name: "Org", slug: "org", owner: owner._id, status: "active",
      plan: "basic", subscriptionStatus: "active", currentPeriodEnd: addDays(new Date(), 30),
    });
    await Membership.create({ org: org._id, user: owner._id, role: "owner", status: "active", email: owner.email });
    await Membership.create({ org: org._id, user: staff._id, role: "staff", status: "active", email: staff.email });
    await Medicine.create({
      name: "M", brand: "B", category: "C", description: "D", image: "/i.jpg",
      price: 10, countInStock: 5, user: owner._id, org: org._id,
    });
    ownerAgent = agentAs(app, owner);
    staffAgent = agentAs(app, staff);
  });

  it("billing is owner-only and reports usage and limits", async () => {
    assert.equal((await staffAgent.get("/api/workspace/billing")).status, 403);
    const res = await ownerAgent.get("/api/workspace/billing");
    assert.equal(res.status, 200);
    assert.equal(res.body.limits.maxMedicines, 500);
    assert.equal(res.body.usage.medicines, 1);
    assert.equal(res.body.usage.staff, 2);
    assert.equal(res.body.plan, "basic");
  });

  it("expired org reads allowed, writes 402, renewal route reachable (503 without gateway config)", async () => {
    await Organization.updateOne({ _id: org._id }, { currentPeriodEnd: addDays(new Date(), -1) });
    assert.equal((await ownerAgent.get("/api/workspace/medicines")).status, 200);
    const write = await ownerAgent.post("/api/workspace/medicines").send({
      name: "N", brand: "B", category: "C", description: "D", image: "/i.jpg", price: 1, countInStock: 1,
    });
    assert.equal(write.status, 402);
    const renew = await ownerAgent.post("/api/workspace/billing/renew");
    assert.equal(renew.status, 503);
  });

  it("successful callback pays once, preserves remaining trial days, and replay does not extend", async () => {
    const trialEnd = addDays(new Date(), 5);
    await Organization.updateOne(
      { _id: org._id },
      { plan: "trial", subscriptionStatus: "trialing", trialEndsAt: trialEnd, currentPeriodEnd: null }
    );
    const payment = await SubscriptionPayment.create({
      org: org._id, plan: "basic", amount: 1000, tranId: "TXN-1",
    });

    const res = await request(app)
      .post("/api/workspace/billing/callback")
      .type("form")
      .send({ pay_status: "Successful", amount: "1000", opt_a: String(payment._id), mer_txnid: "M1" });
    assert.equal(res.status, 303);

    const updatedOrg = await Organization.findById(org._id);
    assert.equal(updatedOrg.plan, "basic");
    assert.equal(updatedOrg.subscriptionStatus, "active");
    const expected = addDays(trialEnd, 30).getTime();
    assert.ok(Math.abs(updatedOrg.currentPeriodEnd.getTime() - expected) < 5000);
    const updatedPayment = await SubscriptionPayment.findById(payment._id);
    assert.equal(updatedPayment.status, "paid");
    assert.ok(updatedPayment.extendedUntil);

    const firstEnd = updatedOrg.currentPeriodEnd.getTime();
    const replay = await request(app)
      .post("/api/workspace/billing/callback")
      .type("form")
      .send({ pay_status: "Successful", amount: "1000", opt_a: String(payment._id), mer_txnid: "M1" });
    assert.equal(replay.status, 303);
    const afterReplay = await Organization.findById(org._id);
    assert.equal(afterReplay.currentPeriodEnd.getTime(), firstEnd);
  });

  it("rejects wrong amount and unknown payment", async () => {
    const payment = await SubscriptionPayment.create({
      org: org._id, plan: "basic", amount: 1000, tranId: "TXN-2",
    });
    const before = await Organization.findById(org._id);
    const wrong = await request(app)
      .post("/api/workspace/billing/callback")
      .type("form")
      .send({ pay_status: "Successful", amount: "500", opt_a: String(payment._id) });
    assert.equal(wrong.status, 303);
    assert.equal((await SubscriptionPayment.findById(payment._id)).status, "failed");
    const orgAfter = await Organization.findById(org._id);
    assert.equal(orgAfter.plan, before.plan);
    assert.equal(orgAfter.currentPeriodEnd.getTime(), before.currentPeriodEnd.getTime());

    const unknown = await request(app)
      .post("/api/workspace/billing/callback")
      .type("form")
      .send({ pay_status: "Successful", amount: "1000", opt_a: "507f1f77bcf86cd799439011" });
    assert.equal(unknown.status, 404);
  });
});
