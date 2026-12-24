import { describe, it, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import app from "../app.js";
import { connectTestDb, clearTestDb, createUser, closeTestDb, agentAs } from "./helpers.js";
import Organization from "../models/orgModel.js";
import Membership from "../models/membershipModel.js";
import Medicine from "../models/medModel.js";
import Order from "../models/orderModel.js";
import { addDays } from "../config/plans.js";

describe("storefront scoping to active pharmacies", () => {
  let admin, patient, ownerA, orgA, orgP, orgS, orgE;
  let medA, medP, medS, medE, orderInA, agentAdmin, agentPatient;

  before(connectTestDb);
  after(closeTestDb);
  beforeEach(async () => {
    await clearTestDb();
    admin = await createUser({ email: "admin@test.com", isAdmin: true });
    patient = await createUser({ email: "patient@test.com" });
    ownerA = await createUser({ email: "ownera@test.com" });

    const baseOrg = { owner: ownerA._id, plan: "basic", subscriptionStatus: "active", currentPeriodEnd: addDays(new Date(), 30) };
    orgA = await Organization.create({ ...baseOrg, name: "Org A", slug: "org-a", status: "active" });
    orgP = await Organization.create({ ...baseOrg, name: "Org P", slug: "org-p", status: "pending", plan: "trial", subscriptionStatus: "trialing", trialEndsAt: null, currentPeriodEnd: null });
    orgS = await Organization.create({ ...baseOrg, name: "Org S", slug: "org-s", status: "suspended" });
    orgE = await Organization.create({ ...baseOrg, name: "Org E", slug: "org-e", status: "active", currentPeriodEnd: addDays(new Date(), -1) });
    await Membership.create({ org: orgA._id, user: ownerA._id, role: "owner", status: "active", email: ownerA.email });

    const med = (org, name) =>
      Medicine.create({
        name, brand: "B", category: "C", description: "D", image: "/i.jpg",
        price: 10, countInStock: 5, user: ownerA._id, org: org._id,
      });
    medA = await med(orgA, "Active Med");
    medP = await med(orgP, "Pending Med");
    medS = await med(orgS, "Suspended Med");
    medE = await med(orgE, "Expired Med");

    orderInA = await Order.create({
      user: patient._id, org: orgA._id,
      orderItems: [{ name: "Active Med", qty: 1, image: "/i.jpg", price: 10, med: medA._id }],
      shippingAddress: { name: "P", address: "A", city: "C", postalCode: "1", contact: "1" },
      paymentMethod: "PayPal", itemsPrice: 10, shippingPrice: 60, totalPrice: 70,
    });
    agentAdmin = agentAs(app, admin);
    agentPatient = agentAs(app, patient);
  });

  it("public medicine list includes only active unexpired orgs with pharmacy info and supports ?org=slug", async () => {
    const res = await request(app).get("/api/meds");
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.map((m) => m.name), ["Active Med"]);
    assert.equal(res.body[0].org.name, "Org A");
    assert.equal(res.body[0].org.slug, "org-a");

    const bySlug = await request(app).get("/api/meds?org=org-a");
    assert.equal(bySlug.body.length, 1);
    const hiddenSlug = await request(app).get("/api/meds?org=org-e");
    assert.equal(hiddenSlug.status, 200);
    assert.deepEqual(hiddenSlug.body, []);

    assert.equal((await request(app).get(`/api/meds/${medA._id}`)).status, 200);
    assert.equal((await request(app).get(`/api/meds/${medP._id}`)).status, 404);
    assert.equal((await request(app).get(`/api/meds/${medS._id}`)).status, 404);
    assert.equal((await request(app).get(`/api/meds/${medE._id}`)).status, 404);
  });

  it("reviews are rejected for medicines of unavailable pharmacies", async () => {
    const res = await agentPatient.post(`/api/meds/${medE._id}/reviews`).send({ rating: 5, comment: "Nice" });
    assert.equal(res.status, 404);
  });

  it("removed admin routes return 404", async () => {
    assert.equal((await agentAdmin.put(`/api/orders/${orderInA._id}/deliver`)).status, 404);
    assert.equal((await agentAdmin.put(`/api/meds/${medA._id}`).send({ name: "x" })).status, 404);
    assert.equal((await agentAdmin.delete(`/api/meds/${medA._id}`)).status, 404);
  });

  it("storefront rejects orders for expired or suspended pharmacies", async () => {
    for (const med of [medE, medS]) {
      const res = await agentPatient.post("/api/orders").send({
        orderItems: [{ _id: med._id, qty: 1 }],
        shippingAddress: { name: "P", address: "A", city: "C", postalCode: "1", contact: "1" },
        paymentMethod: "PayPal",
      });
      assert.equal(res.status, 400);
    }
  });

  it("patient order history still works and admin list is read-only", async () => {
    const mine = await agentPatient.get("/api/orders/mine");
    assert.equal(mine.status, 200);
    assert.equal(mine.body.length, 1);
    assert.equal(String(mine.body[0].org), String(orgA._id));
    const all = await agentAdmin.get("/api/orders");
    assert.equal(all.status, 200);
    assert.equal(all.body.length, 1);
  });
});
