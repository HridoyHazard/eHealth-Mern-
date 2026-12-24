import { describe, it, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { connectTestDb, clearTestDb, createUser, closeTestDb } from "./helpers.js";
import Organization from "../models/orgModel.js";
import Membership from "../models/membershipModel.js";
import Medicine from "../models/medModel.js";
import Order from "../models/orderModel.js";
import { migrateTenancy } from "../scripts/migrate-tenancy.js";

describe("migrateTenancy", () => {
  before(connectTestDb);
  after(closeTestDb);
  beforeEach(clearTestDb);

  it("creates default org and assigns medicines, orders and owner membership idempotently", async () => {
    const admin = await createUser({ email: "admin@test.com", isAdmin: true });
    const med1 = await Medicine.collection.insertOne({
      name: "A", brand: "B", category: "C", description: "d", image: "i",
      price: 10, countInStock: 5, user: admin._id,
    });
    await Medicine.collection.insertOne({
      name: "D", brand: "B", category: "C", description: "d", image: "i",
      price: 10, countInStock: 5, user: admin._id,
    });
    await Order.collection.insertOne({
      user: admin._id,
      orderItems: [{ name: "A", qty: 1, image: "i", price: 10, med: med1.insertedId }],
      shippingAddress: { name: "n", address: "a", city: "c", postalCode: "p", contact: "1" },
      paymentMethod: "PayPal", itemsPrice: 10, shippingPrice: 60, totalPrice: 70,
    });

    const first = await migrateTenancy();
    const second = await migrateTenancy();

    assert.equal(first.createdOrg, true);
    assert.equal(second.createdOrg, false);
    assert.equal(await Organization.countDocuments(), 1);
    assert.equal(await Medicine.countDocuments({ org: first.orgId }), 2);
    const order = await Order.findOne({});
    assert.equal(String(order.org), String(first.orgId));
    assert.equal(await Membership.countDocuments({ org: first.orgId, role: "owner", status: "active" }), 1);
  });
});
