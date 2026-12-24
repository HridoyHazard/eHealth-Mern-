import { describe, it, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import app from "../app.js";
import { connectTestDb, clearTestDb, createUser, closeTestDb, agentAs } from "./helpers.js";
import Organization from "../models/orgModel.js";
import Medicine from "../models/medModel.js";
import Order from "../models/orderModel.js";
import { addDays } from "../config/plans.js";

const validAddress = {
  name: "Patient",
  address: "1 Health St",
  city: "Dhaka",
  postalCode: "1000",
  contact: "01700000000",
};

describe("order organization scoping", () => {
  let admin, patient, orgA, orgB, medA, medB;

  before(connectTestDb);
  after(closeTestDb);
  beforeEach(async () => {
    await clearTestDb();
    admin = await createUser({ email: "admin@test.com", isAdmin: true });
    patient = await createUser({ email: "patient@test.com" });
    orgA = await Organization.create({
      name: "Org A", slug: "org-a", owner: admin._id, status: "active",
      plan: "basic", subscriptionStatus: "active", currentPeriodEnd: addDays(new Date(), 30),
    });
    orgB = await Organization.create({
      name: "Org B", slug: "org-b", owner: admin._id, status: "active",
      plan: "basic", subscriptionStatus: "active", currentPeriodEnd: addDays(new Date(), 30),
    });
    const base = { brand: "B", category: "C", description: "d", image: "i", price: 10, countInStock: 5, user: admin._id };
    medA = await Medicine.create({ ...base, name: "Med A", org: orgA._id });
    medB = await Medicine.create({ ...base, name: "Med B", org: orgB._id });
  });

  it("rejects an order whose items span two pharmacies", async () => {
    const res = await agentAs(app, patient).post("/api/orders").send({
      orderItems: [{ _id: medA._id, qty: 1 }, { _id: medB._id, qty: 1 }],
      shippingAddress: validAddress,
      paymentMethod: "PayPal",
    });
    assert.equal(res.status, 400);
    assert.match(res.body.message, /same pharmacy/i);
  });

  it("stores the pharmacy org on a single-pharmacy order", async () => {
    const res = await agentAs(app, patient).post("/api/orders").send({
      orderItems: [{ _id: medA._id, qty: 1 }],
      shippingAddress: validAddress,
      paymentMethod: "PayPal",
    });
    assert.equal(res.status, 201);
    assert.equal(String(res.body.org), String(orgA._id));
    assert.equal(await Order.countDocuments({ org: orgA._id }), 1);
  });

  it("rejects an order for an expired pharmacy", async () => {
    await Organization.updateOne({ _id: orgA._id }, { currentPeriodEnd: addDays(new Date(), -1) });
    const res = await agentAs(app, patient).post("/api/orders").send({
      orderItems: [{ _id: medA._id, qty: 1 }],
      shippingAddress: validAddress,
      paymentMethod: "PayPal",
    });
    assert.equal(res.status, 400);
    assert.match(res.body.message, /not accepting orders/i);
  });

  it("admin cannot create medicines via the removed route", async () => {
    const res = await agentAs(app, admin).post("/api/meds").send({});
    assert.equal(res.status, 404);
  });
});
