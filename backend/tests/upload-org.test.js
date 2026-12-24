import { describe, it, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import app from "../app.js";
import { connectTestDb, clearTestDb, createUser, closeTestDb, agentAs } from "./helpers.js";
import Organization from "../models/orgModel.js";
import Membership from "../models/membershipModel.js";
import { addDays } from "../config/plans.js";

const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64"
);

function upload(agent) {
  return agent
    .post("/api/upload")
    .attach("image", png, { filename: "pill.png", contentType: "image/png" });
}

function cleanup(res) {
  if (res.body?.image) {
    try {
      fs.rmSync(path.join(process.cwd(), res.body.image));
    } catch {
      // ignore
    }
  }
}

describe("upload authorization for org members", () => {
  let admin, org, staff, owner;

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
  });

  it("org staff and platform admin can upload images", async () => {
    const staffRes = await upload(agentAs(app, staff));
    assert.equal(staffRes.status, 200);
    cleanup(staffRes);
    const adminRes = await upload(agentAs(app, admin));
    assert.equal(adminRes.status, 200);
    cleanup(adminRes);
  });

  it("suspended org member gets 403, expired org member gets 402", async () => {
    await Organization.updateOne({ _id: org._id }, { status: "suspended" });
    const suspended = await upload(agentAs(app, staff));
    assert.equal(suspended.status, 403);
    await Organization.updateOne(
      { _id: org._id },
      { status: "active", currentPeriodEnd: addDays(new Date(), -1) }
    );
    const expired = await upload(agentAs(app, staff));
    assert.equal(expired.status, 402);
  });

  it("non-member signed-in user is rejected", async () => {
    const outsider = await createUser({ email: "outsider@test.com" });
    const res = await upload(agentAs(app, outsider));
    assert.equal(res.status, 403);
  });

  it("multi-membership uploader must name an org they belong to", async () => {
    const orgB = await Organization.create({
      name: "Org B", slug: "org-b", owner: owner._id, status: "active",
      plan: "basic", subscriptionStatus: "active", currentPeriodEnd: addDays(new Date(), 30),
    });
    await Membership.create({ org: orgB._id, user: staff._id, role: "staff", status: "active", email: staff.email });
    assert.equal((await upload(agentAs(app, staff))).status, 400);
    assert.equal(
      (await upload(agentAs(app, staff).set("X-Org-Id", "507f1f77bcf86cd799439011"))).status,
      403
    );
    const orgC = await Organization.create({
      name: "Org C", slug: "org-c", owner: owner._id, status: "active",
      plan: "basic", subscriptionStatus: "active", currentPeriodEnd: addDays(new Date(), 30),
    });
    assert.equal(
      (await upload(agentAs(app, staff).set("X-Org-Id", String(orgC._id)))).status,
      403
    );
  });
});
