import { describe, it, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import axios from "axios";
import app from "../app.js";
import { connectTestDb, clearTestDb, createUser, closeTestDb, agentAs } from "./helpers.js";
import Organization from "../models/orgModel.js";
import Membership from "../models/membershipModel.js";
import Medicine from "../models/medModel.js";
import SubscriptionPayment from "../models/subscriptionPaymentModel.js";
import { addDays } from "../config/plans.js";

const savedEnv = {};

describe("pharmacy subscription billing", () => {
  let owner, staff, org, ownerAgent, staffAgent;

  before(async () => {
    await connectTestDb();
    for (const k of ["AAMARPAY_STORE_ID", "AAMARPAY_SIGNATURE_KEY", "AAMARPAY_SANDBOX"]) {
      savedEnv[k] = process.env[k];
    }
    process.env.AAMARPAY_STORE_ID = "test-store";
    process.env.AAMARPAY_SIGNATURE_KEY = "test-signature";
    process.env.AAMARPAY_SANDBOX = "true";
  });
  after(async () => {
    for (const [k, v] of Object.entries(savedEnv)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
    await closeTestDb();
  });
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

  it("expired org reads allowed and writes return 402", async () => {
    await Organization.updateOne({ _id: org._id }, { currentPeriodEnd: addDays(new Date(), -1) });
    assert.equal((await ownerAgent.get("/api/workspace/medicines")).status, 200);
    const write = await ownerAgent.post("/api/workspace/medicines").send({
      name: "N", brand: "B", category: "C", description: "D", image: "/i.jpg", price: 1, countInStock: 1,
    });
    assert.equal(write.status, 402);
  });

  it("pending payments in billing history do not expose payment ids or transaction ids", async () => {
    await SubscriptionPayment.create({ org: org._id, plan: "basic", amount: 1000, tranId: "PENDING-TXN" });
    const res = await ownerAgent.get("/api/workspace/billing");
    assert.equal(res.status, 200);
    const pending = res.body.payments.find((p) => p.status === "pending");
    assert.ok(pending);
    assert.equal(pending._id, undefined);
    assert.equal(pending.tranId, undefined);
    assert.equal(pending.gatewayTxnId, undefined);
  });

  it("successful verified callback pays once, preserves remaining trial days, stores gateway txn and replay does not extend", async (t) => {
    const trialEnd = addDays(new Date(), 5);
    await Organization.updateOne(
      { _id: org._id },
      { plan: "trial", subscriptionStatus: "trialing", trialEndsAt: trialEnd, currentPeriodEnd: null }
    );
    const payment = await SubscriptionPayment.create({
      org: org._id, plan: "basic", amount: 1000, tranId: "TXN-1",
    });
    t.mock.method(axios, "get", async (url, cfg) => {
      assert.match(url, /trxcheck/);
      assert.equal(cfg.params.request_id, "TXN-1");
      assert.equal(cfg.params.store_id, "test-store");
      assert.equal(cfg.params.signature_key, "test-signature");
      return { data: { pay_status: "Successful", amount: "1000", mer_txnid: "TXN-1", pg_txnid: "PG-1" } };
    });

    const res = await request(app)
      .post("/api/workspace/billing/callback")
      .type("form")
      .send({ pay_status: "Successful", amount: "1000", opt_a: String(payment._id), mer_txnid: "TXN-1" });
    assert.equal(res.status, 303);

    const updatedOrg = await Organization.findById(org._id);
    assert.equal(updatedOrg.plan, "basic");
    assert.equal(updatedOrg.subscriptionStatus, "active");
    const expected = addDays(trialEnd, 30).getTime();
    assert.ok(Math.abs(updatedOrg.currentPeriodEnd.getTime() - expected) < 5000);
    const updatedPayment = await SubscriptionPayment.findById(payment._id);
    assert.equal(updatedPayment.status, "paid");
    assert.equal(updatedPayment.gatewayTxnId, "PG-1");
    assert.ok(updatedPayment.extendedUntil);

    const firstEnd = updatedOrg.currentPeriodEnd.getTime();
    const replay = await request(app)
      .post("/api/workspace/billing/callback")
      .type("form")
      .send({ pay_status: "Successful", amount: "1000", opt_a: String(payment._id), mer_txnid: "TXN-1" });
    assert.equal(replay.status, 303);
    const afterReplay = await Organization.findById(org._id);
    assert.equal(afterReplay.currentPeriodEnd.getTime(), firstEnd);
  });

  it("concurrent successful callbacks extend the subscription exactly once", async (t) => {
    const trialEnd = addDays(new Date(), 5);
    await Organization.updateOne(
      { _id: org._id },
      { plan: "trial", subscriptionStatus: "trialing", trialEndsAt: trialEnd, currentPeriodEnd: null }
    );
    const payment = await SubscriptionPayment.create({
      org: org._id, plan: "basic", amount: 1000, tranId: "TXN-RACE",
    });
    t.mock.method(axios, "get", async () => ({
      data: { pay_status: "Successful", amount: "1000", mer_txnid: "TXN-RACE", pg_txnid: "PG-RACE" },
    }));

    const body = { pay_status: "Successful", amount: "1000", opt_a: String(payment._id), mer_txnid: "TXN-RACE" };
    const [r1, r2] = await Promise.all([
      request(app).post("/api/workspace/billing/callback").type("form").send(body),
      request(app).post("/api/workspace/billing/callback").type("form").send(body),
    ]);
    assert.equal(r1.status, 303);
    assert.equal(r2.status, 303);

    const updatedOrg = await Organization.findById(org._id);
    const expected = addDays(trialEnd, 30).getTime();
    assert.ok(Math.abs(updatedOrg.currentPeriodEnd.getTime() - expected) < 5000);
    assert.equal((await SubscriptionPayment.findById(payment._id)).status, "paid");
  });

  it("does not activate from a forged callback when gateway verification reports failure", async (t) => {
    const payment = await SubscriptionPayment.create({
      org: org._id, plan: "basic", amount: 1000, tranId: "TXN-FORGED",
    });
    const before = await Organization.findById(org._id);
    t.mock.method(axios, "get", async () => ({
      data: { pay_status: "Failed", amount: "1000", mer_txnid: "TXN-FORGED" },
    }));

    const res = await request(app)
      .post("/api/workspace/billing/callback")
      .type("form")
      .send({ pay_status: "Successful", amount: "1000", opt_a: String(payment._id), mer_txnid: "TXN-FORGED" });
    assert.equal(res.status, 303);
    assert.equal((await SubscriptionPayment.findById(payment._id)).status, "failed");
    const after = await Organization.findById(org._id);
    assert.equal(after.plan, before.plan);
    assert.equal(after.currentPeriodEnd.getTime(), before.currentPeriodEnd.getTime());
  });

  it("rejects mismatched, tampered and unknown payments", async (t) => {
    const payment = await SubscriptionPayment.create({
      org: org._id, plan: "basic", amount: 1000, tranId: "TXN-2",
    });
    const before = await Organization.findById(org._id);

    // Body transaction id does not match the payment's transaction.
    const mismatch = await request(app)
      .post("/api/workspace/billing/callback")
      .type("form")
      .send({ pay_status: "Successful", amount: "1000", opt_a: String(payment._id), mer_txnid: "OTHER" });
    assert.equal(mismatch.status, 400);

    // Gateway reports a lower amount than the plan price.
    t.mock.method(axios, "get", async () => ({
      data: { pay_status: "Successful", amount: "500", mer_txnid: "TXN-2" },
    }));
    const wrong = await request(app)
      .post("/api/workspace/billing/callback")
      .type("form")
      .send({ pay_status: "Successful", amount: "1000", opt_a: String(payment._id), mer_txnid: "TXN-2" });
    assert.equal(wrong.status, 303);
    assert.equal((await SubscriptionPayment.findById(payment._id)).status, "failed");
    const orgAfter = await Organization.findById(org._id);
    assert.equal(orgAfter.plan, before.plan);
    assert.equal(orgAfter.currentPeriodEnd.getTime(), before.currentPeriodEnd.getTime());

    const unknown = await request(app)
      .post("/api/workspace/billing/callback")
      .type("form")
      .send({ pay_status: "Successful", amount: "1000", opt_a: "507f1f77bcf86cd799439011", mer_txnid: "X" });
    assert.equal(unknown.status, 404);
  });
});
