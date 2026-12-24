import { describe, it, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import app from "../app.js";
import { connectTestDb, clearTestDb, createUser, closeTestDb, agentAs } from "./helpers.js";

describe("organization onboarding and identity", () => {
  let owner, ownerAgent;

  before(connectTestDb);
  after(closeTestDb);
  beforeEach(async () => {
    await clearTestDb();
    owner = await createUser({ email: "owner@test.com" });
    ownerAgent = agentAs(app, owner);
  });

  it("creates a pending pharmacy org with an active owner membership and unique slug", async () => {
    const res = await ownerAgent.post("/api/orgs").send({ name: "City Care Pharmacy" });
    assert.equal(res.status, 201);
    assert.equal(res.body.organization.status, "pending");
    assert.equal(res.body.organization.slug, "city-care-pharmacy");
    assert.equal(res.body.membership.role, "owner");
    assert.equal(res.body.membership.status, "active");
    const second = await ownerAgent.post("/api/orgs").send({ name: "City Care Pharmacy" });
    assert.equal(second.body.organization.slug, "city-care-pharmacy-2");
  });

  it("rejects blank org names and unauthenticated creation", async () => {
    const blank = await ownerAgent.post("/api/orgs").send({ name: "   " });
    assert.equal(blank.status, 400);
    const anon = await request(app).post("/api/orgs").send({ name: "X" });
    assert.equal(anon.status, 401);
  });

  it("GET /api/workspace/me lists the caller's active memberships", async () => {
    await ownerAgent.post("/api/orgs").send({ name: "City Care Pharmacy" });
    const res = await ownerAgent.get("/api/workspace/me");
    assert.equal(res.status, 200);
    assert.equal(res.body.length, 1);
    assert.equal(res.body[0].orgSlug, "city-care-pharmacy");
    assert.equal(res.body[0].role, "owner");
    assert.equal(res.body[0].orgStatus, "pending");
  });

  it("login and profile responses include memberships summary", async () => {
    const created = await ownerAgent.post("/api/orgs").send({ name: "City Care Pharmacy" });
    const login = await request(app)
      .post("/api/users/auth")
      .send({ email: "owner@test.com", password: "password123" });
    assert.equal(login.status, 200);
    assert.equal(login.body.memberships.length, 1);
    assert.equal(login.body.memberships[0].orgId, String(created.body.organization._id));
    const profile = await ownerAgent.get("/api/users/profile");
    assert.equal(profile.status, 200);
    assert.equal(profile.body.memberships[0].orgSlug, "city-care-pharmacy");
  });
});
