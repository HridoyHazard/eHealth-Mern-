import { describe, it, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import app from "../app.js";
import { connectTestDb, clearTestDb, createUser, closeTestDb, agentAs } from "./helpers.js";
import Organization from "../models/orgModel.js";
import Membership from "../models/membershipModel.js";
import { addDays } from "../config/plans.js";

const tokenFromUrl = (url) => url.split("/").pop();

describe("workspace staff invites", () => {
  let owner, staffUser, org, ownerAgent, staffAgent, orgMember;

  before(connectTestDb);
  after(closeTestDb);
  beforeEach(async () => {
    await clearTestDb();
    owner = await createUser({ email: "owner@test.com" });
    staffUser = await createUser({ email: "staff@test.com" });
    org = await Organization.create({
      name: "Org", slug: "org", owner: owner._id, status: "active",
      plan: "basic", subscriptionStatus: "active", currentPeriodEnd: addDays(new Date(), 30),
    });
    orgMember = await Membership.create({ org: org._id, user: owner._id, role: "owner", status: "active", email: owner.email });
    await Membership.create({ org: org._id, user: staffUser._id, role: "staff", status: "active", email: staffUser.email });
    ownerAgent = agentAs(app, owner);
    staffAgent = agentAs(app, staffUser);
  });

  it("owner invites staff and staff cannot access staff routes", async () => {
    const invite = await ownerAgent.post("/api/workspace/staff").send({ email: "newstaff@test.com" });
    assert.equal(invite.status, 201);
    assert.ok(invite.body.inviteUrl.includes("/workspace/invite/"));
    assert.equal((await staffAgent.get("/api/workspace/staff")).status, 403);
    assert.equal((await staffAgent.post("/api/workspace/staff").send({ email: "x@test.com" })).status, 403);
    const list = await ownerAgent.get("/api/workspace/staff");
    assert.equal(list.status, 200);
    assert.ok(list.body.every((m) => !("inviteToken" in m)));
  });

  it("rejects blank/invalid email and duplicate membership or pending invite", async () => {
    assert.equal((await ownerAgent.post("/api/workspace/staff").send({ email: "bad" })).status, 400);
    assert.equal((await ownerAgent.post("/api/workspace/staff").send({ email: "staff@test.com" })).status, 400);
    assert.equal((await ownerAgent.post("/api/workspace/staff").send({ email: "newstaff@test.com" })).status, 201);
    const dup = await ownerAgent.post("/api/workspace/staff").send({ email: "newstaff@test.com" });
    assert.equal(dup.status, 400);
  });

  it("accepts an invite only for the matching email and only once", async () => {
    const invite = await ownerAgent.post("/api/workspace/staff").send({ email: "newstaff@test.com" });
    const token = tokenFromUrl(invite.body.inviteUrl);
    const wrong = await createUser({ email: "other@test.com" });
    const wrongRes = await agentAs(app, wrong).post(`/api/invites/${token}/accept`);
    assert.equal(wrongRes.status, 403);
    const right = await createUser({ email: "newstaff@test.com" });
    const rightAgent = agentAs(app, right);
    const ok = await rightAgent.post(`/api/invites/${token}/accept`);
    assert.equal(ok.status, 200);
    assert.equal(ok.body.membership.status, "active");
    const me = await rightAgent.get("/api/workspace/me");
    assert.equal(me.body[0].role, "staff");
    const replay = await rightAgent.post(`/api/invites/${token}/accept`);
    assert.equal(replay.status, 400);
  });

  it("counts invited seats toward the limit and frees them when the invite expires", async () => {
    const ownerT = await createUser({ email: "ownert@test.com" });
    const orgT = await Organization.create({
      name: "Trial Org", slug: "trial-org", owner: ownerT._id, status: "active",
      plan: "trial", subscriptionStatus: "trialing", trialEndsAt: addDays(new Date(), 10),
    });
    await Membership.create({ org: orgT._id, user: ownerT._id, role: "owner", status: "active", email: ownerT.email });
    const agentT = agentAs(app, ownerT);
    assert.equal((await agentT.post("/api/workspace/staff").send({ email: "a@test.com" })).status, 201);
    assert.equal((await agentT.post("/api/workspace/staff").send({ email: "b@test.com" })).status, 400);
    await Membership.updateOne({ org: orgT._id, email: "a@test.com" }, { inviteExpiresAt: addDays(new Date(), -1) });
    assert.equal((await agentT.post("/api/workspace/staff").send({ email: "b@test.com" })).status, 201);
  });

  it("rejects accepting an invite while the org is suspended", async () => {
    const invite = await ownerAgent.post("/api/workspace/staff").send({ email: "newstaff@test.com" });
    const token = tokenFromUrl(invite.body.inviteUrl);
    await Membership.updateOne({ _id: orgMember._id }, { role: "staff" });
    await Organization.updateOne({ _id: org._id }, { status: "suspended" });
    const user = await createUser({ email: "newstaff@test.com" });
    const res = await agentAs(app, user).post(`/api/invites/${token}/accept`);
    assert.equal(res.status, 403);
  });

  it("rechecks the seat limit at accept time and rejects overflow", async () => {
    const invite = await ownerAgent.post("/api/workspace/staff").send({ email: "overflow@test.com" });
    const token = tokenFromUrl(invite.body.inviteUrl);
    for (let i = 0; i < 3; i += 1) {
      const u = await createUser({ email: `extra${i}@test.com` });
      await Membership.create({ org: org._id, user: u._id, role: "staff", status: "active", email: u.email });
    }
    const user = await createUser({ email: "overflow@test.com" });
    const res = await agentAs(app, user).post(`/api/invites/${token}/accept`);
    assert.equal(res.status, 400);
    assert.match(res.body.message, /full/i);
  });

  it("rejects accepting an expired invite", async () => {
    const invite = await ownerAgent.post("/api/workspace/staff").send({ email: "late@test.com" });
    const token = tokenFromUrl(invite.body.inviteUrl);
    await Membership.updateOne(
      { org: org._id, email: "late@test.com" },
      { inviteExpiresAt: addDays(new Date(), -1) }
    );
    const user = await createUser({ email: "late@test.com" });
    const res = await agentAs(app, user).post(`/api/invites/${token}/accept`);
    assert.equal(res.status, 400);
    assert.match(res.body.message, /expired/i);
  });

  it("owner cannot be removed; staff can; foreign membership 404", async () => {
    const ownerMembership = await Membership.findOne({ org: org._id, role: "owner" });
    const selfRemove = await ownerAgent.delete(`/api/workspace/staff/${ownerMembership._id}`);
    assert.equal(selfRemove.status, 400);
    const staffMembership = await Membership.findOne({ org: org._id, user: staffUser._id });
    const removed = await ownerAgent.delete(`/api/workspace/staff/${staffMembership._id}`);
    assert.equal(removed.status, 200);
    const otherOwner = await createUser({ email: "otherowner@test.com" });
    const orgB = await Organization.create({
      name: "Org B", slug: "org-b", owner: otherOwner._id, status: "active",
      plan: "basic", subscriptionStatus: "active", currentPeriodEnd: addDays(new Date(), 30),
    });
    const orgBMember = await Membership.create({ org: orgB._id, user: otherOwner._id, role: "owner", status: "active", email: otherOwner.email });
    const foreign = await ownerAgent.delete(`/api/workspace/staff/${orgBMember._id}`);
    assert.equal(foreign.status, 404);
  });
});
