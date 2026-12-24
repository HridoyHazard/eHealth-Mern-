import { describe, it, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import app from "../app.js";
import { connectTestDb, clearTestDb, createUser, closeTestDb, agentAs } from "./helpers.js";
import Organization from "../models/orgModel.js";
import Membership from "../models/membershipModel.js";
import Medicine from "../models/medModel.js";
import Order from "../models/orderModel.js";
import { addDays } from "../config/plans.js";

describe("workspace orders", () => {
  let admin, patient, ownerA, staffA, ownerB, orgA, orgB, orderInA, orderInB;
  let agentA, agentStaff, agentPatient, agentAdmin;

  before(connectTestDb);
  after(closeTestDb);
  beforeEach(async () => {
    await clearTestDb();
    admin = await createUser({ email: "admin@test.com", isAdmin: true });
    patient = await createUser({ email: "patient@test.com" });
    ownerA = await createUser({ email: "ownera@test.com" });
    staffA = await createUser({ email: "staffa@test.com" });
    ownerB = await createUser({ email: "ownerb@test.com" });
    const base = { plan: "basic", subscriptionStatus: "active", currentPeriodEnd: addDays(new Date(), 30) };
    orgA = await Organization.create({ ...base, name: "Org A", slug: "org-a", owner: ownerA._id, status: "active" });
    orgB = await Organization.create({ ...base, name: "Org B", slug: "org-b", owner: ownerB._id, status: "active" });
    await Membership.create({ org: orgA._id, user: ownerA._id, role: "owner", status: "active", email: ownerA.email });
    await Membership.create({ org: orgA._id, user: staffA._id, role: "staff", status: "active", email: staffA.email });
    await Membership.create({ org: orgB._id, user: ownerB._id, role: "owner", status: "active", email: ownerB.email });

    const makeOrder = async (org, name) => {
      const med = await Medicine.create({
        name, brand: "B", category: "C", description: "D", image: "/i.jpg",
        price: 10, countInStock: 5, user: ownerA._id, org: org._id,
      });
      return Order.create({
        user: patient._id, org: org._id,
        orderItems: [{ name, qty: 1, image: "/i.jpg", price: 10, med: med._id }],
        shippingAddress: { name: "P", address: "A", city: "C", postalCode: "1", contact: "1" },
        paymentMethod: "PayPal", itemsPrice: 10, shippingPrice: 60, totalPrice: 70,
      });
    };
    orderInA = await makeOrder(orgA, "Med A");
    orderInB = await makeOrder(orgB, "Med B");
    agentA = agentAs(app, ownerA);
    agentStaff = agentAs(app, staffA);
    agentPatient = agentAs(app, patient);
    agentAdmin = agentAs(app, admin);
  });

  it("workspace order lists are scoped and foreign orders return 404", async () => {
    const mine = await agentA.get("/api/workspace/orders");
    assert.equal(mine.status, 200);
    assert.equal(mine.body.length, 1);
    assert.equal(String(mine.body[0].org), String(orgA._id));
    assert.equal((await agentA.get(`/api/workspace/orders/${orderInB._id}`)).status, 404);
    assert.equal((await agentA.put(`/api/workspace/orders/${orderInB._id}/deliver`)).status, 404);
  });

  it("staff can deliver own order and patient sees it delivered", async () => {
    const res = await agentStaff.put(`/api/workspace/orders/${orderInA._id}/deliver`);
    assert.equal(res.status, 200);
    assert.equal(res.body.isDelivered, true);
    const patientView = await agentPatient.get(`/api/orders/${orderInA._id}`);
    assert.equal(patientView.status, 200);
    assert.equal(patientView.body.isDelivered, true);
  });

  it("patient and non-member platform admin cannot deliver via workspace", async () => {
    assert.equal((await agentPatient.put(`/api/workspace/orders/${orderInA._id}/deliver`)).status, 403);
    assert.equal((await agentAdmin.put(`/api/workspace/orders/${orderInA._id}/deliver`)).status, 403);
  });

  it("expired org can read orders but not deliver", async () => {
    await Organization.updateOne({ _id: orgA._id }, { currentPeriodEnd: addDays(new Date(), -1) });
    assert.equal((await agentStaff.get("/api/workspace/orders")).status, 200);
    assert.equal((await agentStaff.put(`/api/workspace/orders/${orderInA._id}/deliver`)).status, 402);
  });
});
