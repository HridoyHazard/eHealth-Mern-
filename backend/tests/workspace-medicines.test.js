import { describe, it, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import app from "../app.js";
import { connectTestDb, clearTestDb, createUser, closeTestDb, agentAs } from "./helpers.js";
import Organization from "../models/orgModel.js";
import Membership from "../models/membershipModel.js";
import Medicine from "../models/medModel.js";
import { addDays } from "../config/plans.js";

const medPayload = {
  name: "New Med",
  brand: "Brand",
  category: "Pain",
  description: "Desc",
  image: "/images/para.jpg",
  price: 50,
  countInStock: 10,
};

async function makeOrg(owner, overrides = {}) {
  const plan = overrides.plan || "basic";
  return Organization.create({
    name: overrides.name || "Org",
    slug: overrides.slug || `org-${owner._id}`,
    owner: owner._id,
    status: overrides.status || "active",
    plan,
    subscriptionStatus: plan === "trial" ? "trialing" : "active",
    trialEndsAt: overrides.trialEndsAt ?? null,
    currentPeriodEnd: overrides.currentPeriodEnd ?? addDays(new Date(), 30),
  });
}

async function makeMed(org, user, overrides = {}) {
  return Medicine.create({
    name: "Med", brand: "B", category: "C", description: "D", image: "/i.jpg",
    price: 10, countInStock: 5, user: user._id, org: org._id, ...overrides,
  });
}

async function member(org, user, role = "staff") {
  return Membership.create({ org: org._id, user: user._id, role, status: "active", email: user.email });
}

describe("workspace org access and medicines", () => {
  let admin, ownerA, staffA, ownerB, orgA, orgB, medA, medB, agentA, agentStaff, agentB;

  before(connectTestDb);
  after(closeTestDb);
  beforeEach(async () => {
    await clearTestDb();
    admin = await createUser({ email: "admin@test.com", isAdmin: true });
    ownerA = await createUser({ email: "ownera@test.com" });
    staffA = await createUser({ email: "staffa@test.com" });
    ownerB = await createUser({ email: "ownerb@test.com" });
    orgA = await makeOrg(ownerA, { name: "Org A", slug: "org-a" });
    orgB = await makeOrg(ownerB, { name: "Org B", slug: "org-b" });
    await member(orgA, ownerA, "owner");
    await member(orgA, staffA, "staff");
    await member(orgB, ownerB, "owner");
    medA = await makeMed(orgA, ownerA, { name: "Med A" });
    medB = await makeMed(orgB, ownerB, { name: "Med B" });
    agentA = agentAs(app, ownerA);
    agentStaff = agentAs(app, staffA);
    agentB = agentAs(app, ownerB);
  });

  it("lists and creates only within the caller's org and ignores body org", async () => {
    const list = await agentA.get("/api/workspace/medicines");
    assert.equal(list.status, 200);
    assert.deepEqual(list.body.map((m) => m.name), ["Med A"]);
    const created = await agentA.post("/api/workspace/medicines").send({ ...medPayload, org: orgB._id });
    assert.equal(created.status, 201);
    assert.equal(String(created.body.org), String(orgA._id));
  });

  it("returns 404 for another org's medicine and 403 for another org's header", async () => {
    assert.equal((await agentA.get(`/api/workspace/medicines/${medB._id}`)).status, 404);
    assert.equal((await agentA.put(`/api/workspace/medicines/${medB._id}`).send({ name: "Hack" })).status, 404);
    assert.equal((await agentA.delete(`/api/workspace/medicines/${medB._id}`)).status, 404);
    const hacked = await agentA.get("/api/workspace/medicines").set("X-Org-Id", String(orgB._id));
    assert.equal(hacked.status, 403);
  });

  it("staff can manage medicines but cannot update the org", async () => {
    const ok = await agentStaff.post("/api/workspace/medicines").send(medPayload);
    assert.equal(ok.status, 201);
    const denied = await agentStaff.put("/api/workspace/org").send({ name: "Nope" });
    assert.equal(denied.status, 403);
    const ownerUpdate = await agentA.put("/api/workspace/org").send({ name: "Org A Renamed" });
    assert.equal(ownerUpdate.status, 200);
    assert.equal(ownerUpdate.body.organization.name, "Org A Renamed");
  });

  it("pending org is read-only: org GET 200, medicines GET/POST 403", async () => {
    const ownerP = await createUser({ email: "ownerp@test.com" });
    const orgP = await makeOrg(ownerP, { slug: "org-p", status: "pending", plan: "trial", trialEndsAt: null, currentPeriodEnd: null });
    await member(orgP, ownerP, "owner");
    const agentP = agentAs(app, ownerP);
    const orgRes = await agentP.get("/api/workspace/org");
    assert.equal(orgRes.status, 200);
    assert.equal(orgRes.body.organization.status, "pending");
    assert.equal((await agentP.get("/api/workspace/overview")).status, 200);
    assert.equal((await agentP.get("/api/workspace/medicines")).status, 403);
    assert.equal((await agentP.post("/api/workspace/medicines").send(medPayload)).status, 403);
  });

  it("suspended org gets 403 everywhere, expired org gets 402 on writes", async () => {
    await Organization.updateOne({ _id: orgA._id }, { status: "suspended" });
    assert.equal((await agentA.get("/api/workspace/medicines")).status, 403);
    assert.equal((await agentA.get("/api/workspace/org")).status, 403);
    await Organization.updateOne({ _id: orgA._id }, { status: "active", currentPeriodEnd: addDays(new Date(), -1) });
    assert.equal((await agentA.get("/api/workspace/medicines")).status, 200);
    assert.equal((await agentA.post("/api/workspace/medicines").send(medPayload)).status, 402);
  });

  it("enforces medicine limits per plan", async () => {
    const ownerT = await createUser({ email: "ownert@test.com" });
    const orgT = await makeOrg(ownerT, {
      slug: "org-t", plan: "trial", currentPeriodEnd: null,
      trialEndsAt: addDays(new Date(), 10),
    });
    await member(orgT, ownerT, "owner");
    const docs = Array.from({ length: 25 }, (_, i) => ({
      name: `T${i}`, brand: "B", category: "C", description: "D", image: "/i.jpg",
      price: 1, countInStock: 1, user: ownerT._id, org: orgT._id,
    }));
    await Medicine.insertMany(docs);
    const agentT = agentAs(app, ownerT);
    const res = await agentT.post("/api/workspace/medicines").send(medPayload);
    assert.equal(res.status, 400);
    assert.match(res.body.message, /25 medicines/);
  });

  it("multi-membership user needs a valid X-Org-Id header", async () => {
    await member(orgB, ownerA, "staff");
    const noHeader = await agentA.get("/api/workspace/medicines");
    assert.equal(noHeader.status, 400);
    const badHeader = await agentA.get("/api/workspace/medicines").set("X-Org-Id", "507f1f77bcf86cd799439011");
    assert.equal(badHeader.status, 403);
    const withB = await agentA.get("/api/workspace/medicines").set("X-Org-Id", String(orgB._id));
    assert.equal(withB.status, 200);
    assert.deepEqual(withB.body.map((m) => m.name), ["Med B"]);
  });

  it("returns overview counts scoped to the org", async () => {
    const res = await agentA.get("/api/workspace/overview");
    assert.equal(res.status, 200);
    assert.equal(res.body.medicines, 1);
    assert.equal(res.body.pendingOrders, 0);
  });
});
