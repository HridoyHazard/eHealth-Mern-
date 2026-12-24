# Pharmacy Workspace Tenancy — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the pharmacy side of eHealth into a multi-tenant SaaS: pharmacies sign up, get approved, pay a monthly AamarPay subscription, invite staff, manage their own medicines and orders, and sell through the shared storefront with strict tenant isolation.

**Architecture:** Add `Organization` and `Membership` models plus org references on `Medicine`/`Order`. A `requireOrgMember` middleware resolves the caller's membership and org (from `X-Org-Id` or their single active membership) and enforces status/role/expiry rules. New `/api/workspace/*` routes handle tenant CRUD, staff and billing; `/api/orgs` handles onboarding and platform super-admin controls. The public storefront lists only active, non-expired orgs and orders belong to one org. Frontend adds onboarding, a `/workspace` area, `/admin/orgs`, and a single-pharmacy cart.

**Tech Stack:** React 18 + CRA + RTK Query, Express 4, Mongoose 7, JWT cookie auth, Nodemailer, AamarPay, Node 22 `node:test` + `supertest` (dev-only).

**Spec:** `docs/superpowers/specs/2026-12-24-pharmacy-workspace-tenancy-design.md`

## Global Constraints

- No new runtime dependencies. Only devDependency added: `supertest` (backend tests).
- Do not change stack/patterns: routes → controllers → models, `asyncHandler`, `res.status(x); throw new Error(...)` error style.
- Plan values (single source `backend/config/plans.js`): `trial` — 14 days, max 25 medicines, max 2 staff; `basic` — BDT 1000 / 30 days, max 500 medicines, max 5 staff. Staff counts include the owner and unexpired invited seats.
- Org statuses: `pending | active | suspended`. Subscription statuses: `trialing | active | expired`. Plans: `trial | basic`.
- Pending org: only `GET /workspace/me`, `GET /workspace/org`, `GET /workspace/overview` succeed; every other workspace route returns 403 "awaiting approval". No trial clock. Suspended org: 403 on every workspace route. Expired subscription: reads allowed, writes 402 "Subscription expired", billing routes still writable.
- Out-of-org objects always return 404. Org scope comes only from the resolved membership/org, never from body/query.
- Invites: 7-day expiry, token single-use, `select: false`, accepting user's email must match.
- Renewal: `currentPeriodEnd = addDays(max(now, effectiveEnd(org)), 30)`; effective end is `trialEndsAt` while `plan === "trial"`, else `currentPeriodEnd`. Callback is idempotent per pending `SubscriptionPayment`.
- Upload route (`POST /api/upload`) allows platform admin or active non-suspended non-expired owner/staff org member; keep existing size/type limits.
- Remove admin medicine mutation routes (`POST/PUT/DELETE /api/meds`) and admin order deliver (`PUT /api/orders/:id/deliver`). Keep `GET /api/orders` admin list read-only.
- Doctors, blood, requests, appointments, auth (other than adding `memberships:` to login/profile responses), reviews unchanged.
- Backend tests: `npm test` → `node --test --test-concurrency=1 backend/tests/`, using `MONGO_URI_TEST`; DB-backed tests skip when it is unset. Frontend verification is `npm run build --prefix frontend` plus rendered checks.

## Review Focus

1. Cross-tenant probing (guessed IDs in params/body, org header from another tenant) → always 404 for foreign objects, 403 for foreign org header; body `org` ignored on create (Tasks 5, 7).
2. Stale cart: an item whose org became suspended/expired between add-to-cart and checkout → `POST /api/orders` rejects the order (Task 7).
3. AamarPay callback replay, tampered amount, or unknown payment → no double extension, no activation, 404 for unknown (Task 8).
4. Invite token reuse, acceptance by a different account, or seat overflow at accept time (Task 6).
5. Multi-membership staff with missing/unknown `X-Org-Id` → deterministic 400/403, never silently picks an org (Task 5); plus upload authorization for org members vs suspended/expired (Task 5).

---

### Task 1: Backend test harness and app/server split

**Files:**
- Create: `backend/app.js`
- Modify: `backend/server.js`
- Modify: `package.json`
- Create: `backend/tests/helpers.js`
- Test: `backend/tests/health.test.js`

**Interfaces:**
- Produces: `backend/app.js` default export = Express app (all middleware/routes, no DB connect, no listen).
- `backend/tests/helpers.js` exports:
  - `hasTestDb: boolean` (`Boolean(process.env.MONGO_URI_TEST)`)
  - `async connectTestDb()` — connect mongoose to `MONGO_URI_TEST` if not already connected
  - `async clearTestDb()` — delete all documents in all collections
  - `async createUser({ name = "Test User", email, password = "password123", isAdmin = false, isVerified = true })` → User doc
  - `async closeTestDb()` — `mongoose.connection.close()`
  - `agentAs(app, user)` → supertest agent with signed-in `jwt` cookie (`jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: "1h" })`)

- [ ] **Step 1: Add test tooling and move app construction**

In `package.json`: add `"test": "node --test --test-concurrency=1 backend/tests/"` and devDependency `"supertest": "^7.0.0"`; run `npm install`.

`backend/app.js` contains everything currently in `server.js` except `connectDB()`, `app.listen(...)`, and `const port`; ends with `export default app;`.

`backend/server.js`:
```js
import dotenv from "dotenv";
dotenv.config();
import connectDB from "./config/db.js";
import app from "./app.js";
const port = process.env.PORT || 5000;
connectDB();
app.listen(port, () => console.log(`Server running on port ${port}`));
```

`backend/tests/helpers.js`: load dotenv; set `process.env.JWT_SECRET ||= "test-secret"`; import `supertest`, `mongoose`, `jwt`, User. `createUser` uses `User.create({...})` (pre-save hook hashes the password).

- [ ] **Step 2: Write the failing test**

`backend/tests/health.test.js`:
```js
import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import app from "../app.js";

test("GET /api/config/paypal returns a clientId string", async () => {
  const res = await request(app).get("/api/config/paypal");
  assert.equal(res.status, 200);
  assert.equal(typeof res.json().clientId, "string");
});
```

- [ ] **Step 3: Run test to verify it fails**

Run: `npm test`
Expected: FAIL — `Cannot find module '../app.js'`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test`
Expected: PASS (1 test).

- [ ] **Step 5: Commit**

```bash
git add package.json package-lock.json backend/app.js backend/server.js backend/tests/helpers.js backend/tests/health.test.js
git commit -m "test: add backend test harness with app/server split"
```

---

### Task 2: Tenancy models and plan rules

**Files:**
- Create: `backend/config/plans.js`
- Create: `backend/models/orgModel.js`
- Create: `backend/models/membershipModel.js`
- Test: `backend/tests/plans.test.js`

**Interfaces:**
- `backend/config/plans.js` exports:
  - `PLANS` (object above, frozen)
  - `addDays(date, days) -> Date`
  - `effectiveEnd(org) -> Date | null` (`org.plan === "trial" ? org.trialEndsAt : org.currentPeriodEnd`, `null` if absent)
  - `isExpired(org, now = new Date()) -> boolean` (`end == null || end.getTime() <= now.getTime()`)
  - `isOrgActive(org, now = new Date()) -> boolean` (`org.status === "active" && !isExpired(org, now)`)
- `Organization` model fields exactly as spec table (`name`, `slug` unique, `type` default `"pharmacy"` enum `["pharmacy"]`, `contact { phone, address, city }`, `owner` ref User required, `status` default `"pending"`, `plan` default `"trial"`, `subscriptionStatus` default `"trialing"`, `trialEndsAt`, `currentPeriodEnd`, timestamps). `contact` subfields optional strings.
- `Membership` model fields: `user` (ObjectId ref User, optional), `org` (ObjectId ref Organization, required), `role` enum `["owner","staff"]` default `"staff"`, `status` enum `["active","invited"]` default `"active"`, `email` required lowercase trim, `inviteToken` `{ type: String, select: false }`, `inviteExpiresAt` Date.
  - Indexes: unique `{ org: 1, email: 1 }`; unique `{ org: 1, user: 1 }` with `partialFilterExpression: { user: { $type: "objectId" } }`; index `{ inviteToken: 1 }` sparse.

- [ ] **Step 1: Write the failing test**

`backend/tests/plans.test.js`:
```js
import test from "node:test";
import assert from "node:assert/strict";
import { PLANS, addDays, effectiveEnd, isExpired, isOrgActive } from "../config/plans.js";

test("plan values match the spec", () => {
  assert.deepEqual(PLANS.trial, { price: 0, durationDays: 14, maxMedicines: 25, maxStaff: 2 });
  assert.deepEqual(PLANS.basic, { price: 1000, durationDays: 30, maxMedicines: 500, maxStaff: 5 });
});

test("effectiveEnd uses trialEndsAt while trialing and currentPeriodEnd after", () => {
  const trialEnd = new Date("2027-01-01T00:00:00Z");
  const periodEnd = new Date("2027-02-01T00:00:00Z");
  assert.equal(effectiveEnd({ plan: "trial", trialEndsAt: trialEnd }).getTime(), trialEnd.getTime());
  assert.equal(effectiveEnd({ plan: "basic", trialEndsAt: trialEnd, currentPeriodEnd: periodEnd }).getTime(), periodEnd.getTime());
  assert.equal(effectiveEnd({ plan: "trial", trialEndsAt: null }), null);
});

test("isExpired is true at the exact end boundary and when no end exists", () => {
  const now = new Date("2027-01-10T00:00:00Z");
  assert.equal(isExpired({ plan: "basic", currentPeriodEnd: now }, now), true);
  assert.equal(isExpired({ plan: "basic", currentPeriodEnd: addDays(now, 1) }, now), false);
  assert.equal(isExpired({ plan: "trial", trialEndsAt: null }, now), true);
});

test("isOrgActive requires active status and unexpired subscription", () => {
  const now = new Date("2027-01-10T00:00:00Z");
  const future = addDays(now, 3);
  assert.equal(isOrgActive({ status: "active", plan: "basic", currentPeriodEnd: future }, now), true);
  assert.equal(isOrgActive({ status: "pending", plan: "basic", currentPeriodEnd: future }, now), false);
  assert.equal(isOrgActive({ status: "suspended", plan: "basic", currentPeriodEnd: future }, now), false);
  assert.equal(isOrgActive({ status: "active", plan: "basic", currentPeriodEnd: now }, now), false);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test`
Expected: FAIL — cannot find `../config/plans.js`.

- [ ] **Step 3: Implement plans + models**

Create `backend/config/plans.js` and the two model files per the Interfaces block. Use `mongoose.Schema` / `mongoose.model` like the other models.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test`
Expected: PASS (5 tests).

- [ ] **Step 5: Commit**

```bash
git add backend/config/plans.js backend/models/orgModel.js backend/models/membershipModel.js backend/tests/plans.test.js
git commit -m "feat: add organization and membership models with plan rules"
```

---

### Task 3: Org fields, migration, seed, single-pharmacy orders, retire admin medicine routes

**Files:**
- Modify: `backend/models/medModel.js`
- Modify: `backend/models/orderModel.js`
- Create: `backend/scripts/migrate-tenancy.js`
- Modify: `backend/seeder.js`
- Modify: `package.json` (add `"migrate:tenancy": "node backend/scripts/migrate-tenancy.js"`)
- Modify: `backend/controller/orderController.js` (addOrderItems)
- Modify: `backend/controller/medicineController.js` (remove create/update/delete + exports)
- Modify: `backend/routes/medicineRoutes.js` (GET list/detail + POST reviews only)
- Test: `backend/tests/migration.test.js`, `backend/tests/order-org.test.js`

**Interfaces:**
- `Medicine` and `Order` gain `org: { type: ObjectId, ref: "Organization", required: true, index: true }`.
- `backend/scripts/migrate-tenancy.js` exports `async migrateTenancy() -> { orgId, createdOrg, medicinesAssigned, ordersAssigned, membershipCreated }`; when executed directly (`import.meta.url` main check) connects DB, runs, logs, disconnects.
  - If no Organization exists: create `{ name: "eHealth Pharmacy", slug: "ehealth-pharmacy", type: "pharmacy", status: "active", plan: "basic", subscriptionStatus: "active", currentPeriodEnd: addDays(new Date(), 3650), owner: firstAdminOrFirstUser._id }`; throw `new Error("No user exists to own the default organization")` if there are users with meds/orders but no user at all.
  - Else use the oldest org as default.
  - `Medicine.updateMany({ org: { $exists: false } }, { $set: { org: defaultOrg._id } })`
  - For each `Order` without `org`: org = first item med's org (looked up from `Medicine`), fallback default org; update.
  - Ensure owner has active owner Membership (`Membership.updateOne({ org, user: owner, role: "owner" }, { $setOnInsert: { status: "active", email: owner.email } }, { upsert: true })`).
- `seeder.js`: after users inserted create the same default org owned by `createdUsers[0]`; meds include `org: org._id`; create owner membership; rest unchanged.
- `addOrderItems`: after loading medicines, reject when any item's org differs from the first (`res.status(400); throw new Error("All items in an order must come from the same pharmacy")`), reject when `!isOrgActive(org)` (need loaded org; `res.status(400); throw new Error("This pharmacy is not accepting orders right now")`), set `org: orgId` on the new Order.
- `medicineRoutes.js`: only `GET /`, `GET /:id`, `POST /:id/reviews`; `medicineController.js` exports only `getMedicines, getMedicineById, createMedicineReview`.

- [ ] **Step 1: Write the failing tests**

`backend/tests/migration.test.js` (describe skipped when `!hasTestDb`):
```js
import { describe, it, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { hasTestDb, connectTestDb, clearTestDb, createUser, closeTestDb } from "./helpers.js";
import Organization from "../models/orgModel.js";
import Membership from "../models/membershipModel.js";
import Medicine from "../models/medModel.js";
import Order from "../models/orderModel.js";
import { migrateTenancy } from "../scripts/migrate-tenancy.js";

describe("migrateTenancy", { skip: !hasTestDb }, () => {
  before(connectTestDb); after(closeTestDb); beforeEach(clearTestDb);

  it("creates default org and assigns medicines, orders and owner membership idempotently", async () => {
    const admin = await createUser({ email: "admin@test.com", isAdmin: true });
    const med1 = await Medicine.collection.insertOne({ name: "A", brand: "B", category: "C", description: "d", image: "i", price: 10, countInStock: 5, user: admin._id });
    const med2 = await Medicine.collection.insertOne({ name: "D", brand: "B", category: "C", description: "d", image: "i", price: 10, countInStock: 5, user: admin._id });
    await Order.collection.insertOne({ user: admin._id, orderItems: [{ name: "A", qty: 1, image: "i", price: 10, med: med1.insertedId }], shippingAddress: { name: "n", address: "a", city: "c", postalCode: "p", contact: "1" }, paymentMethod: "PayPal", itemsPrice: 10, shippingPrice: 60, totalPrice: 70 });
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
```

`backend/tests/order-org.test.js`:
```js
// setup: admin, two active orgs (currentPeriodEnd +30d), med per org
it("rejects an order whose items span two pharmacies", async () => {
  const res = await agentAs(app, patient).post("/api/orders").send({ orderItems: [{ _id: medA._id, qty: 1 }, { _id: medB._id, qty: 1 }], shippingAddress: validAddress, paymentMethod: "PayPal" });
  assert.equal(res.status, 400);
});
it("stores the pharmacy org on a single-pharmacy order", async () => {
  const res = await agentAs(app, patient).post("/api/orders").send({ orderItems: [{ _id: medA._id, qty: 1 }], shippingAddress: validAddress, paymentMethod: "PayPal" });
  assert.equal(res.status, 201);
  assert.equal(String(res.body.org), String(orgA._id));
});
it("admin cannot create medicines via the removed route", async () => {
  const res = await agentAs(app, admin).post("/api/meds").send({});
  assert.equal(res.status, 404);
});
```
(patient = verified non-admin user; validAddress = `{ name, address, city, postalCode, contact }`; use `agentAs(app, user)`.)

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test`
Expected: FAIL — `migrate-tenancy.js` missing, order-org tests fail on missing `org`/400/404.

- [ ] **Step 3: Implement**

Add `org` to both schemas; create migration script and npm script; update seeder; update `addOrderItems` (derive org, validate single-org + `isOrgActive`); remove admin medicine mutation controller functions/routes. Do not touch `isAdmin` semantics elsewhere.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test`
Expected: all PASS.

- [ ] **Step 5: Commit**

```bash
git add -A backend/models backend/scripts backend/seeder.js backend/controller backend/routes package.json backend/tests
git commit -m "feat: scope medicines and orders to organizations with migration"
```

---

### Task 4: Onboarding and identity API

**Files:**
- Create: `backend/utils/memberships.js`
- Create: `backend/controller/orgController.js`
- Create: `backend/routes/orgRoutes.js`
- Create: `backend/routes/workspaceRoutes.js`
- Modify: `backend/app.js` (mount `/api/orgs`, `/api/workspace`)
- Modify: `backend/controller/userController.js` (login + `getUserProfile` include `memberships`)
- Test: `backend/tests/orgs.test.js`

**Interfaces:**
- `backend/utils/memberships.js` exports `async membershipsSummary(userId) -> [{ orgId, orgName, orgSlug, role, orgStatus, plan, subscriptionStatus }]` — active memberships only, populated org.
- `backend/controller/orgController.js` exports `createOrg`, `getOrgs` (Task 8 fills), `updateOrg` (Task 8 fills).
  - `createOrg` (POST `/api/orgs`, `protect`): body `{ name, contact?: { phone, address, city } }`; 400 if name blank. Slug = lowercase name, non-alphanumerics → `-`, collapse/trim `-` (empty slug → `"pharmacy"`); if taken append `-2`, `-3`, … (check `Organization.exists({ slug })`). Create org `status: "pending"`; create owner membership `{ org, user: req.user._id, role: "owner", status: "active", email: req.user.email }`; return 201 `{ organization, membership }`.
  - Response shape for org: full `Organization` doc.
- `GET /api/workspace/me` (protect): returns `await membershipsSummary(req.user._id)`.
- `authUser` and `getUserProfile` responses add `memberships: await membershipsSummary(user._id)`.
- `orgRoutes.js`: `router.route("/").post(protect, createOrg)`; `workspaceRoutes.js`: `router.route("/me").get(protect, getWorkspaceMe)` (controller inline in `orgController.js` export `getWorkspaceMe`).

- [ ] **Step 1: Write the failing test**

`backend/tests/orgs.test.js` (describe gated on `hasTestDb`):
```js
it("creates a pending pharmacy org with an active owner membership and unique slug", async () => {
  const user = await createUser({ email: "owner@test.com" });
  const agent = agentAs(app, user);
  const res = await agent.post("/api/orgs").send({ name: "City Care Pharmacy" });
  assert.equal(res.status, 201);
  assert.equal(res.body.organization.status, "pending");
  assert.equal(res.body.organization.slug, "city-care-pharmacy");
  assert.equal(res.body.membership.role, "owner");
  assert.equal(res.body.membership.status, "active");
  const second = await agent.post("/api/orgs").send({ name: "City Care Pharmacy" });
  assert.equal(second.body.organization.slug, "city-care-pharmacy-2");
});
it("GET /api/workspace/me lists the caller's active memberships", async () => {
  const res = await ownerAgent.get("/api/workspace/me");
  assert.equal(res.status, 200);
  assert.equal(res.body.length, 1);
  assert.equal(res.body[0].orgSlug, "city-care-pharmacy");
  assert.equal(res.body[0].role, "owner");
});
it("login and profile responses include memberships summary", async () => {
  const login = await request(app).post("/api/users/auth").send({ email: "owner@test.com", password: "password123" });
  assert.equal(login.status, 200);
  assert.equal(login.body.memberships.length, 1);
  const profile = await ownerAgent.get("/api/users/profile");
  assert.equal(profile.body.memberships[0].orgId, res.body.organization._id);
});
it("rejects unauthenticated org creation", async () => {
  const res = await request(app).post("/api/orgs").send({ name: "X" });
  assert.equal(res.status, 401);
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test`
Expected: FAIL — routes missing (404).

- [ ] **Step 3: Implement**

Add `membershipsSummary`, `createOrg`, `getWorkspaceMe`; mount routers; add `memberships` to login/profile responses and include `memberships` in the user object saved by frontend on login (frontend later). Ensure `getUserProfile` returns it (check the existing response shape in `userController.js`).

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test`
Expected: all PASS.

- [ ] **Step 5: Commit**

```bash
git add backend/utils/memberships.js backend/controller/orgController.js backend/routes/orgRoutes.js backend/routes/workspaceRoutes.js backend/app.js backend/controller/userController.js backend/tests/orgs.test.js
git commit -m "feat: add pharmacy onboarding and workspace identity endpoints"
```

---

### Task 5: Org access middleware, org profile, workspace medicines, upload authorization

**Files:**
- Create: `backend/middleware/orgMiddleware.js`
- Create: `backend/controller/workspaceOrgController.js`
- Create: `backend/controller/workspaceMedicineController.js`
- Modify: `backend/routes/workspaceRoutes.js`
- Modify: `backend/routes/uploadRoutes.js`
- Test: `backend/tests/workspace-medicines.test.js`, `backend/tests/upload-org.test.js`

**Interfaces:**
- `backend/middleware/orgMiddleware.js` exports:
  - `requireOrgMember({ roles = ["owner", "staff"], allowPending = false } = {})` (factory, used after `protect`):
    - Resolve org: `req.headers["x-org-id"]` if present → membership `{ user: req.user._id, org: header, status: "active" }`; invalid/unknown → 403 "Not a member of this organization". If header absent → memberships for user with `status: "active"`; 0 → 403 "Not a member of any organization"; >1 → 400 "Select an organization with X-Org-Id"; 1 → use it.
    - Load org (missing → 403); attach `req.org`, `req.membership`.
    - Role not in `roles` → 403 "Not authorized for this action".
    - Org `suspended` → 403 "Organization is suspended".
    - Org `pending` and (!`allowPending` or `req.method !== "GET"`) → 403 "Organization is awaiting approval".
  - `requireActiveSubscription` — if `isExpired(req.org)` → 402 "Subscription expired"; else next.
  - `requireAdminOrOrgMember` — `req.user.isAdmin` → next; else resolve like `requireOrgMember()` (non-GET not applicable since upload is POST; pending blocked, suspended 403, expired 402).
- `workspaceOrgController.js` exports `getOrg`, `updateOrg`, `getOverview`:
  - `getOrg`: return `req.org` plus `{ effectiveEnd: effectiveEnd(req.org), isExpired: isExpired(req.org) }` (shape `{ organization, effectiveEnd, isExpired }`).
  - `updateOrg`: owner; body `{ name?, contact? }`; update, save, return `{ organization }`.
  - `getOverview`: `{ medicines, pendingOrders, effectiveEnd, isExpired }` where `medicines = Medicine.countDocuments({ org })`, `pendingOrders = Order.countDocuments({ org, isDelivered: false })`.
- `workspaceMedicineController.js` exports `listMedicines`, `getMedicine`, `createMedicine`, `updateMedicine`, `deleteMedicine`:
  - list: `Medicine.find({ org: req.org._id }).sort({ createdAt: -1 })`.
  - get/update/delete: find `{ _id: req.params.id, org: req.org._id }`; missing → 404 "Medicine not found".
  - create: body `{ name, price, image, brand, category, description, countInStock }`; require name/brand/category/image/description (trimmed non-empty) → 400 "Please fill in all medicine fields"; price/countInStock clamped non-negative like existing admin controller; enforce `await Medicine.countDocuments({ org }) >= PLANS[req.org.plan].maxMedicines` → 400 `"Your ${req.org.plan} plan allows up to ${PLANS[req.org.plan].maxMedicines} medicines"`; always set `org: req.org._id`, `user: req.user._id` (ignore body org).
  - update: same field optional updates as existing controller.
- Routes (`protect` first):
  - `GET /org` → `requireOrgMember({ allowPending: true }), getOrg`; `PUT /org` → `requireOrgMember({ roles: ["owner"] }), requireActiveSubscription, updateOrg`.
  - `GET /overview` → `requireOrgMember({ allowPending: true }), getOverview`.
  - `GET /medicines` → `requireOrgMember()`; `POST /medicines` → `requireOrgMember(), requireActiveSubscription, createMedicine`; `GET/PUT/DELETE /medicines/:id` with same pattern (PUT/DELETE include `requireActiveSubscription`).
- `uploadRoutes.js`: replace `admin` with `requireAdminOrOrgMember` (after `protect`).

- [ ] **Step 1: Write the failing tests**

`backend/tests/workspace-medicines.test.js` (setup helper creates admin, orgA active basic (end +30d) with ownerA/staffA, orgB active with ownerB, medA/medB; agents via `agentAs`):
```js
it("lists and creates only within the caller's org and ignores body org", async () => {
  const list = await agentA.get("/api/workspace/medicines");
  assert.deepEqual(list.body.map(m => m.name), ["Med A"]);
  const created = await agentA.post("/api/workspace/medicines").send({ ...medPayload, org: orgB._id });
  assert.equal(created.status, 201);
  assert.equal(String(created.body.org), String(orgA._id));
});
it("returns 404 for another org's medicine and 403 for another org's header", async () => {
  const get = await agentA.get(`/api/workspace/medicines/${medB._id}`);
  assert.equal(get.status, 404);
  const hacked = await agentA.get("/api/workspace/medicines").set("X-Org-Id", String(orgB._id));
  assert.equal(hacked.status, 403);
});
it("staff can manage medicines but cannot update the org", async () => {
  const ok = await agentStaff.post("/api/workspace/medicines").send(medPayload);
  assert.equal(ok.status, 201);
  const denied = await agentStaff.put("/api/workspace/org").send({ name: "Nope" });
  assert.equal(denied.status, 403);
});
it("pending org is read-only: org GET 200, medicines GET/POST 403", async () => {
  assert.equal((await pendingAgent.get("/api/workspace/org")).status, 200);
  assert.equal((await pendingAgent.get("/api/workspace/medicines")).status, 403);
  assert.equal((await pendingAgent.post("/api/workspace/medicines").send(medPayload)).status, 403);
});
it("suspended org gets 403 everywhere, expired org gets 402 on writes", async () => {
  // suspend orgA via collection update -> GET /workspace/medicines 403
  // expire orgA currentPeriodEnd past -> GET 200, POST 402
});
it("enforces medicine limits per plan", async () => {
  // trial org with 25 raw-inserted meds -> 26th POST 400
});
it("multi-membership user without header gets 400, with unknown header 403", async () => {
  // user in orgA and orgB, no X-Org-Id -> 400; X-Org-Id random ObjectId -> 403
});
```

`backend/tests/upload-org.test.js`:
```js
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
it("org staff can upload an image; platform admin can; suspended org member gets 403; expired gets 402", async () => {
  const ok = await agentStaff.post("/api/upload").attach("image", png, { filename: "pill.png", contentType: "image/png" });
  assert.equal(ok.status, 200);
  // admin -> 200; suspended -> 403; expired -> 402
});
```
(delete created files from `uploads/` after tests or accept temp artifacts; use `fs.rmSync` on `ok.body.image`.)

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test`
Expected: FAIL — middleware/controllers/routes missing.

- [ ] **Step 3: Implement**

Create middleware, controllers, wire workspace routes and upload authorization per Interfaces.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test`
Expected: all PASS.

- [ ] **Step 5: Commit**

```bash
git add backend/middleware/orgMiddleware.js backend/controller/workspaceOrgController.js backend/controller/workspaceMedicineController.js backend/routes/workspaceRoutes.js backend/routes/uploadRoutes.js backend/tests/workspace-medicines.test.js backend/tests/upload-org.test.js
git commit -m "feat: add org-scoped workspace medicines, access middleware and upload authorization"
```

---

### Task 6: Staff invites and acceptance

**Files:**
- Create: `backend/controller/workspaceStaffController.js`
- Create: `backend/routes/inviteRoutes.js`
- Modify: `backend/routes/workspaceRoutes.js`
- Modify: `backend/app.js` (mount `/api/invites`)
- Test: `backend/tests/staff.test.js`

**Interfaces:**
- `workspaceStaffController.js` exports `listStaff`, `inviteStaff`, `removeStaff`:
  - `listStaff`: owner only (route enforced); `Membership.find({ org: req.org._id }).populate("user", "name email")` without `inviteToken`; return array.
  - `inviteStaff`: body `{ email }`; validate with `/^\S+@\S+\.\S+$/` (400 "Please provide a valid email address"); normalize lowercase. Existing membership `{ org, email }` that is active or unexpired invite → 400 "This email is already a member or invited". Seat count = `Membership.countDocuments({ org, $or: [{ status: "active" }, { status: "invited", inviteExpiresAt: { $gt: now } }] })`; if `>= PLANS[req.org.plan].maxStaff` → 400 "Your plan allows up to N staff seats". Token = `crypto.randomBytes(32).toString("hex")`; create `{ org, role: "staff", status: "invited", email, inviteToken: token, inviteExpiresAt: addDays(now, 7) }`. Email via `SendEmailUtility(email, html, "You're invited to join <org name> on eHealth")` with link `${CLIENT_URL()}/workspace/invite/${token}`. Response 201 `{ message: "Invitation sent", ...(process.env.NODE_ENV !== "production" && !process.env.EMAIL_HOST ? { inviteUrl } : {}) }`.
  - `removeStaff`: params `membershipId`; find `{ _id, org: req.org._id }` else 404; if `role === "owner"` → 400 "The owner cannot be removed"; delete; return `{ message: "Member removed" }`.
- `inviteRoutes.js`: `POST /:token/accept` with `protect` → controller `acceptInvite` (in workspaceStaffController):
  - `Membership.findOne({ inviteToken: token, status: "invited" }).select("+inviteToken")` (note: `inviteToken` is select:false — query by token works; use `.select("+inviteToken")` only if needed for comparison; can also query `{ inviteToken: token }` directly). None → 400 "This invite is invalid or has already been used".
  - Expired (`inviteExpiresAt <= now`) → 400 "This invite has expired".
  - `email !== req.user.email.toLowerCase()` → 403 "This invite belongs to a different account".
  - Seat re-check excluding this membership: active + unexpired invites with `_id: { $ne: membership._id }` combined < `PLANS[org.plan].maxStaff` else 400 seat message (load org).
  - Org suspended → 403 "Organization is suspended".
  - Set `user: req.user._id`, `status: "active"`, `inviteToken: undefined`, `inviteExpiresAt: undefined`; return `{ message: "Invitation accepted", membership }`.
- Workspace routes: `GET /staff` → `requireOrgMember({ roles: ["owner"] }), listStaff`; `POST /staff` → `requireOrgMember({ roles: ["owner"] }), requireActiveSubscription, inviteStaff`; `DELETE /staff/:membershipId` → `requireOrgMember({ roles: ["owner"] }), requireActiveSubscription, removeStaff`.

- [ ] **Step 1: Write the failing test**

`backend/tests/staff.test.js`:
```js
it("owner invites staff and staff cannot access staff routes", async () => {
  const invite = await agentOwner.post("/api/workspace/staff").send({ email: "newstaff@test.com" });
  assert.equal(invite.status, 201);
  assert.ok(invite.body.inviteUrl.includes("/workspace/invite/"));
  assert.equal((await agentStaff.get("/api/workspace/staff")).status, 403);
  assert.equal((await agentStaff.post("/api/workspace/staff").send({ email: "x@test.com" })).status, 403);
});
it("accepts an invite only for the matching email, once, and enforces seat limit", async () => {
  // trial org: owner + 1 seat left -> invite accepted by matching user becomes active membership
  // replay token -> 400; wrong-email user -> 403
  // second invite while full -> 400; expire the pending invite -> new invite succeeds
});
it("owner cannot be removed; staff can; foreign membership 404", async () => {
  // DELETE owner membership by owner -> 400
  // DELETE staff membership -> 200
  // DELETE orgB membership id on orgA -> 404
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test`
Expected: FAIL — routes 404.

- [ ] **Step 3: Implement**

Per Interfaces. Import `SendEmailUtility` from `backend/utils/sendEmailUtility.js`; compute `CLIENT_URL` like `userController.js` (`(process.env.CLIENT_URL || "http://localhost:3000").replace(/\/$/, "")`).

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test`
Expected: all PASS.

- [ ] **Step 5: Commit**

```bash
git add backend/controller/workspaceStaffController.js backend/routes/inviteRoutes.js backend/routes/workspaceRoutes.js backend/app.js backend/tests/staff.test.js
git commit -m "feat: add workspace staff invites with seat limits"
```

---

### Task 7: Workspace orders and storefront scoping

**Files:**
- Create: `backend/controller/workspaceOrderController.js`
- Modify: `backend/routes/workspaceRoutes.js`
- Modify: `backend/controller/medicineController.js`
- Modify: `backend/controller/orderController.js`
- Modify: `backend/routes/orderRoutes.js`
- Test: `backend/tests/storefront-scope.test.js`, `backend/tests/workspace-orders.test.js`

**Interfaces:**
- `workspaceOrderController.js` exports `listOrders`, `getOrder`, `deliverOrder`:
  - list: `Order.find({ org: req.org._id }).populate("user", "name email").sort({ createdAt: -1 })`.
  - get: find `{ _id: id, org: req.org._id }` populated; 404 "Order not found".
  - deliver: same scoped find; set `isDelivered: true`, `deliveredAt: new Date()`; return updated order.
- Workspace routes: `GET /orders`, `GET /orders/:id` → `requireOrgMember()`; `PUT /orders/:id/deliver` → `requireOrgMember(), requireActiveSubscription, deliverOrder`.
- `medicineController.js`:
  - `getMedicines`: load orgs `{ status: "active" }` from `Organization`, filter `isOrgActive(org)`; `filter.org = { $in: activeIds }`; if `req.query.org` (slug) → find org in active list with slug; if none return `[]`, else `filter.org = org._id`. Query `.populate("org", "name slug contact")`.
  - `getMedicineById`: findById populated; 404 if missing or `!isOrgActive(med.org)`.
  - `createMedicineReview`: after finding med, populate org? Simpler check `const org = await Organization.findById(med.org)`; if `!org || !isOrgActive(org)` → 404 "Medicine not found".
- `orderController.js`: remove `updateOrderToDelivered` and its export; `getOrders` unchanged (all orders for admin, read-only). Keep `getMyOrders`, `getOrderById`, payment endpoints.
- `orderRoutes.js`: remove `/:id/deliver` route.

- [ ] **Step 1: Write the failing tests**

`backend/tests/storefront-scope.test.js`:
```js
it("public medicine list includes only active unexpired orgs with pharmacy info and supports ?org=slug", async () => {
  const res = await request(app).get("/api/meds");
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.map(m => m.name).sort(), ["Active Med"]); // pending/suspended/expired orgs excluded
  assert.equal(res.body[0].org.name, "Org A");
  const bySlug = await request(app).get("/api/meds?org=org-a");
  assert.equal(bySlug.body.length, 1);
  const hidden = await request(app).get(`/api/meds/${pendingOrgMed._id}`);
  assert.equal(hidden.status, 404);
});
it("removed admin routes return 404 and storefront rejects orders for expired orgs", async () => {
  assert.equal((await agentAdmin.put(`/api/orders/${orderInA._id}/deliver`)).status, 404);
  // expired org medicine -> POST /api/orders -> 400
});
```

`backend/tests/workspace-orders.test.js`:
```js
it("workspace order lists are scoped and foreign orders return 404", async () => {
  const mine = await agentA.get("/api/workspace/orders");
  assert.equal(mine.body.length, 1);
  assert.equal((await agentA.get(`/api/workspace/orders/${orderInB._id}`)).status, 404);
  assert.equal((await agentA.put(`/api/workspace/orders/${orderInB._id}/deliver`)).status, 404);
});
it("staff can deliver own order and patient still sees it delivered", async () => {
  const res = await agentStaff.put(`/api/workspace/orders/${orderInA._id}/deliver`);
  assert.equal(res.status, 200);
  assert.equal(res.body.isDelivered, true);
  // GET /api/orders/:id as patient -> isDelivered true
});
it("patient and platform admin cannot deliver via workspace unless members", async () => {
  assert.equal((await agentPatient.put(`/api/workspace/orders/${orderInA._id}/deliver`)).status, 403);
  assert.equal((await agentAdmin.put(`/api/workspace/orders/${orderInA._id}/deliver`)).status, 403);
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test`
Expected: FAIL — routes missing, public list leaks hidden orgs, admin deliver still 200.

- [ ] **Step 3: Implement**

Per Interfaces; remove unused imports/exports so no dead admin mutation code stays in `medicineController.js`/`orderController.js`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test`
Expected: all PASS.

- [ ] **Step 5: Commit**

```bash
git add backend/controller backend/routes backend/tests
git commit -m "feat: scope storefront to active pharmacies and workspace orders"
```

---

### Task 8: Subscription billing and platform org admin API

**Files:**
- Create: `backend/models/subscriptionPaymentModel.js`
- Create: `backend/controller/workspaceBillingController.js`
- Modify: `backend/controller/orgController.js` (`getOrgs`, `updateOrg`)
- Modify: `backend/routes/workspaceRoutes.js` (billing routes)
- Modify: `backend/routes/orgRoutes.js` (admin routes)
- Test: `backend/tests/billing.test.js`, `backend/tests/admin-orgs.test.js`

**Interfaces:**
- `SubscriptionPayment` fields: `org` ref required, `plan` String default `"basic"`, `amount` Number required, `gateway` default `"aamarpay"`, `tranId` String required unique, `status` enum `["pending", "paid", "failed"]` default `"pending"`, `paidAt` Date, `extendedUntil` Date, timestamps.
- `workspaceBillingController.js` exports `getBilling`, `renewBilling`, `billingCallback`:
  - `getBilling` (owner): `{ plan, subscriptionStatus, trialEndsAt, currentPeriodEnd, effectiveEnd, isExpired, usage: { medicines, staff }, limits: PLANS[org.plan], payments }` where staff usage = active + unexpired invited memberships, payments = last 20 sorted newest first.
  - `renewBilling` (owner, org not pending/suspended — expired allowed): if `!AAMARPAY_STORE_ID || !AAMARPAY_SIGNATURE_KEY` → 503 "AamarPay is not configured on this server". Create pending `SubscriptionPayment { org, plan: "basic", amount: PLANS.basic.price, tranId: uuidv4() }`. POST AamarPay `jsonpost.php` (sandbox unless `AAMARPAY_SANDBOX === "false"`, same as `orderController.MakePayment`) with form fields: `cus_name` owner name, `cus_email` owner email, `cus_phone` org.contact.phone || "01700000000", `amount: PLANS.basic.price`, `tran_id: payment.tranId`, `signature_key`, `store_id`, `currency: "BDT"`, `desc: "eHealth pharmacy subscription (30 days)"`, `cus_add1`/`cus_city`/`cus_country: "Bangladesh"`, `opt_a: String(payment._id)`, `success_url`/`fail_url`/`cancel_url`: `${serverUrl}/api/workspace/billing/callback`, `type: "json"`. Gateway rejection (`data.result !== "true"`) → mark payment failed, 502. Return gateway data `{ payment_url, ... }` as existing order flow does.
  - `billingCallback` (public): body `{ pay_status, amount, opt_a, mer_txnid, ... }`. Load payment by id `opt_a`; missing → 404 "Payment not found". If `payment.status === "paid"` → skip mutation (idempotent). Else if `pay_status === "Successful"` and `Number(amount) >= payment.amount`: load org; `const base = effectiveEnd(org); const start = base && base > now ? base : now; const newEnd = addDays(start, PLANS.basic.durationDays);` set org `plan: "basic"`, `subscriptionStatus: "active"`, `currentPeriodEnd: newEnd`; payment `status: "paid"`, `paidAt: now`, `extendedUntil: newEnd`; save both. Else set payment `status: "failed"` (only from pending). Redirect 303 to `${CLIENT_URL}/workspace/billing?status=<paid|failed|cancelled>&payment=<payment._id>`.
- Workspace billing routes: `GET /billing` → `requireOrgMember({ roles: ["owner"] }), getBilling`; `POST /billing/renew` → `requireOrgMember({ roles: ["owner"] }), renewBilling`; `POST /billing/callback` → `billingCallback` (mounted **before** `protect`, no auth; place on `workspaceRoutes` before other routes or separate router `router.post("/billing/callback", billingCallback)` at top — avoid `protect`).
- `orgController.js`:
  - `getOrgs` (admin): all orgs newest first, populate `owner` `"name email"`, attach `medicinesCount` and `ordersCount` via `countDocuments`.
  - `updateOrg` (admin): body `{ action?, plan?, subscriptionStatus?, trialEndsAt?, currentPeriodEnd? }`. `action: "approve"` → only when `status === "pending"` (else 400 "Only pending organizations can be approved"): set `status: "active"`, `plan: "trial"`, `subscriptionStatus: "trialing"`, `trialEndsAt: addDays(new Date(), PLANS.trial.durationDays)`. `action: "suspend"` → `status: "suspended"`. `action: "reactivate"` → `status: "active"`. Optional fields: validate plan in `Object.keys(PLANS)` (400 otherwise), subscriptionStatus in `["trialing","active","expired"]`, dates parsed to valid Date (400 otherwise), assign. Save; return updated org. 404 if not found.
- `orgRoutes.js`: `router.route("/").get(protect, admin, getOrgs)`; `router.route("/:id").put(protect, admin, updateOrg)`.

- [ ] **Step 1: Write the failing tests**

`backend/tests/billing.test.js`:
```js
it("billing is owner-only and reports usage and limits", async () => {
  assert.equal((await agentStaff.get("/api/workspace/billing")).status, 403);
  const res = await agentOwner.get("/api/workspace/billing");
  assert.equal(res.status, 200);
  assert.equal(res.body.limits.maxMedicines, 500);
  assert.equal(res.body.usage.medicines, 1);
});
it("expired org reads allowed, writes 402, renewal route reachable (503 without gateway config)", async () => {
  // expire orgA -> GET /workspace/medicines 200, POST 402, POST /api/workspace/billing/renew 503 (no env)
});
it("successful callback pays once, preserves remaining trial days, and replay does not extend", async () => {
  // org trial trialEndsAt = now+5d; pending payment amount 1000
  const res = await request(app).post("/api/workspace/billing/callback").type("form").send({ pay_status: "Successful", amount: "1000", opt_a: String(payment._id), mer_txnid: "T1" });
  assert.equal(res.status, 303);
  const org = await Organization.findById(org._id);
  assert.equal(org.plan, "basic");
  assert.equal(org.subscriptionStatus, "active");
  const expected = addDays(trialEnd, 30);
  assert.ok(Math.abs(org.currentPeriodEnd - expected) < 5000);
  const firstEnd = org.currentPeriodEnd.getTime();
  await request(app).post("/api/workspace/billing/callback").type("form").send({ pay_status: "Successful", amount: "1000", opt_a: String(payment._id) });
  assert.equal((await Organization.findById(org._id)).currentPeriodEnd.getTime(), firstEnd);
});
it("rejects wrong amount and unknown payment", async () => {
  // amount 500 -> payment status failed, org unchanged; unknown opt_a -> 404
});
```

`backend/tests/admin-orgs.test.js`:
```js
it("only platform admin can list orgs", async () => {
  assert.equal((await agentOwner.get("/api/orgs")).status, 403);
  const res = await agentAdmin.get("/api/orgs");
  assert.equal(res.status, 200);
  assert.equal(res.body.length, 1);
  assert.ok("medicinesCount" in res.body[0]);
});
it("approval starts the 14-day trial; suspend blocks workspace; reactivate restores", async () => {
  const approve = await agentAdmin.put(`/api/orgs/${pendingOrg._id}`).send({ action: "approve" });
  assert.equal(approve.body.status, "active");
  assert.equal(approve.body.plan, "trial");
  assert.equal(approve.body.subscriptionStatus, "trialing");
  // trialEndsAt within ~14d of now
  await agentAdmin.put(`/api/orgs/${pendingOrg._id}`).send({ action: "suspend" });
  // owner workspace GET /org -> 403
  await agentAdmin.put(`/api/orgs/${pendingOrg._id}`).send({ action: "reactivate" });
  // owner workspace GET /org -> 200
});
it("admin can manually set plan and dates", async () => {
  // PUT { plan: "basic", currentPeriodEnd: ISO } -> persisted
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test`
Expected: FAIL — billing/admin routes missing.

- [ ] **Step 3: Implement**

Per Interfaces. Reuse the AamarPay axios pattern from `orderController.MakePayment`. Ensure the callback route is registered without `protect` and that `/billing/callback` is matched before `/:id`-style routes if any.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test`
Expected: all PASS.

- [ ] **Step 5: Commit**

```bash
git add backend/models/subscriptionPaymentModel.js backend/controller/workspaceBillingController.js backend/controller/orgController.js backend/routes/workspaceRoutes.js backend/routes/orgRoutes.js backend/tests/billing.test.js backend/tests/admin-orgs.test.js
git commit -m "feat: add pharmacy subscription billing and platform org administration"
```

---

### Task 9: Frontend foundation — API slices, workspace guards, header

**Files:**
- Modify: `frontend/src/constants.js`
- Modify: `frontend/src/slices/apiSlice.js`
- Create: `frontend/src/slices/orgsApiSlice.js`
- Create: `frontend/src/slices/workspaceApiSlice.js`
- Create: `frontend/src/components/WorkspaceRoute.jsx`
- Modify: `frontend/src/components/Header.jsx`
- Modify: `frontend/src/index.js` (add `/for-pharmacies` placeholder later; header link only here)

**Interfaces:**
- Constants add: `ORGS_URL = "/api/orgs"`, `WORKSPACE_URL = "/api/workspace"`, `INVITES_URL = "/api/invites"`.
- `apiSlice.js`: `baseQuery` wraps `fetchBaseQuery` with `prepareHeaders(headers => { const orgId = localStorage.getItem("workspaceOrg"); if (orgId) headers.set("X-Org-Id", orgId); return headers; })`; add tagTypes `"Organizations", "Workspace", "WorkspaceOrders", "WorkspaceStaff", "Billing", "WorkspaceMedicines"`.
- `orgsApiSlice.js` exports hooks: `useCreateOrgMutation`, `useGetOrgsQuery`, `useUpdateOrgMutation`, `useGetWorkspaceMeQuery`, `useAcceptInviteMutation`.
- `workspaceApiSlice.js` exports hooks: `useGetWorkspaceOrgQuery`, `useUpdateWorkspaceOrgMutation`, `useGetWorkspaceOverviewQuery`, `useGetWorkspaceMedicinesQuery`, `useGetWorkspaceMedicineDetailsQuery`, `useCreateWorkspaceMedicineMutation`, `useUpdateWorkspaceMedicineMutation`, `useDeleteWorkspaceMedicineMutation`, `useGetWorkspaceOrdersQuery`, `useGetWorkspaceOrderDetailsQuery`, `useDeliverWorkspaceOrderMutation`, `useGetWorkspaceStaffQuery`, `useInviteStaffMutation`, `useRemoveStaffMutation`, `useGetBillingQuery`, `useRenewBillingMutation`.
- `WorkspaceRoute.jsx`: signed out → `/login?redirect=...`; signed in → `useGetWorkspaceMeQuery()`; loading → `<Loader />`; no active memberships → `<Navigate to="/for-pharmacies" replace />`; sets `localStorage.setItem("workspaceOrg", firstOrgId)` when none stored or stored org not in memberships; renders `<Outlet />`.
- `Header.jsx`: guests get a "For pharmacies" link in the nav (to `/for-pharmacies`); signed-in users with `userInfo.memberships?.length > 0` get a dropdown item "My workspace" → `/workspace` (above Sign out). Admin keeps existing admin links.

- [ ] **Step 1: Implement slices and guard**

Create the files per Interfaces, following existing RTK Query patterns in `medsApiSlice.js` and `usersApiSlice.js` (invalidate tags on mutations, `providesTags` on queries).

- [ ] **Step 2: Verify build**

Run: `npm run build --prefix frontend`
Expected: "Compiled successfully" (warnings ok).

- [ ] **Step 3: Commit**

```bash
git add frontend/src/constants.js frontend/src/slices/apiSlice.js frontend/src/slices/orgsApiSlice.js frontend/src/slices/workspaceApiSlice.js frontend/src/components/WorkspaceRoute.jsx frontend/src/components/Header.jsx
git commit -m "feat: add workspace API slices, route guard and header entry"
```

---

### Task 10: Frontend onboarding and workspace shell

**Files:**
- Create: `frontend/src/Screens/Workspace/ForPharmacies.jsx`
- Create: `frontend/src/Screens/Workspace/WorkspaceLayout.jsx`
- Create: `frontend/src/Screens/Workspace/Overview.jsx`
- Create: `frontend/src/Screens/Workspace/Settings.jsx`
- Create: `frontend/src/Screens/Workspace/InviteAccept.jsx`
- Create: `frontend/src/Screens/Workspace/workspace.css` (or extend `theme.css` with `eh-workspace-*` classes using existing tokens)
- Modify: `frontend/src/index.js`
- Modify: `frontend/src/slices/authSlice.js` (login already stores response as userInfo; no change unless memberships need refresh — ensure login mutation response includes memberships by backend; `getUserProfile` via `/api/workspace/me` used by guard)

**Interfaces:**
- Routes added in `index.js`:
  - public `/for-pharmacies` → `<ForPharmacies />`
  - private (`PrivateRoute`): `/workspace/invite/:token` → `<InviteAccept />`
  - private + `<WorkspaceRoute />`: `/workspace` layout → index `<Overview />`, `settings` `<Settings />` (medicines/orders/staff/billing routes added in Task 11).
- `WorkspaceLayout.tsx`/`.jsx`: fetches `useGetWorkspaceOrgQuery()`, `useGetBillingQuery()` only if role is owner? Billing is owner-only; use `useGetWorkspaceMeQuery`/localStorage role. Layout shows:
  - Pending state banner "Your pharmacy is awaiting approval" with org name, no nav links except Overview/Settings disabled (or hidden).
  - Suspended banner "This workspace is suspended. Contact support."
  - Subscription state strip: trial "Trial ends in N days" (or expired), basic "Active until <date>", expired "Subscription expired — renew to keep selling" with link/button to `/workspace/billing`. Rendered in header of workspace.
  - Nav tabs: Overview, Medicines, Orders always; Staff, Billing, Settings only for owner. On mobile, horizontal scroll tabs.
  - Org switcher `<select>` in the strip when memberships > 1: on change `localStorage.setItem("workspaceOrg", id)` and reload/invalidate queries.
  - Role from memberships entry matching selected org.
- `ForPharmacies.jsx`: hero explaining "Run your pharmacy on eHealth"; if not signed in, links to register/login with `redirect=/for-pharmacies`; if signed in and has a membership, button to `/workspace`; otherwise a create form (name, phone, address, city) calling `useCreateOrgMutation`, on success store `workspaceOrg` and navigate `/workspace`.
- `Overview.jsx`: cards (medicines count, pending orders, subscription end date/status) from `useGetWorkspaceOverviewQuery`; empty-state guidance for pending ("We'll activate your account shortly").
- `Settings.jsx`: owner edit org profile form (`useUpdateWorkspaceOrgMutation`), disabled if pending? backend allows only active; show explanatory note; hide/disable for staff.
- `InviteAccept.jsx`: shows invite token summary, calls `useAcceptInviteMutation` on button click; on success sets `workspaceOrg` to returned membership org id, navigates `/workspace`; error message on failure. If not signed in, PrivateRoute handles redirect.
- All screens handle loading (`Loader`), error (`Message`), empty states; accessible labels on form inputs; buttons keyboard reachable.

- [ ] **Step 1: Implement screens and routes per Interfaces**

Reuse `PageHeader`, `FormContainer`, `StatusBadge`, `EmptyState`, `Loader`, `Message`. Use `--eh-*` tokens from `theme.css`; no new palette, no purple gradients.

- [ ] **Step 2: Verify build**

Run: `npm run build --prefix frontend`
Expected: compiled successfully.

- [ ] **Step 3: Commit**

```bash
git add frontend/src/Screens/Workspace frontend/src/index.js frontend/src/assets/styles
git commit -m "feat: add pharmacy onboarding and workspace shell"
```

---

### Task 11: Workspace management screens and storefront single-pharmacy cart

**Files:**
- Create: `frontend/src/Screens/Workspace/Medicines.jsx`
- Create: `frontend/src/Screens/Workspace/MedicineFormScreen.jsx`
- Create: `frontend/src/Screens/Workspace/Orders.jsx`
- Create: `frontend/src/Screens/Workspace/Staff.jsx`
- Create: `frontend/src/Screens/Workspace/Billing.jsx`
- Modify: `frontend/src/index.js` (workspace child routes)
- Modify: `frontend/src/components/Medicine.jsx` (show pharmacy name)
- Modify: `frontend/src/Screens/Medicine/MedicineScreenDetails.jsx` (show pharmacy; single-pharmacy add-to-cart prompt)
- Modify: `frontend/src/slices/cartSlice.js` (single-pharmacy guard)
- Modify: `frontend/src/Screens/Order And Cart/CartScreen.jsx` / `CheckOutSteps`/`PlaceOrderScreen.jsx` (show fulfilling pharmacy)
- Modify: `frontend/src/components/admin/MedicineForm.jsx` if needed to accept submit handler props (inspect it; keep backward compatibility or reuse as-is)

**Interfaces:**
- Routes under `/workspace`: `medicines` → `<Medicines />`, `medicines/new` → `<MedicineFormScreen />`, `medicines/:id/edit` → `<MedicineFormScreen />`, `orders` → `<Orders />`, `staff` → `<Staff />`, `billing` → `<Billing />`.
- `Medicines.jsx`: table/cards of `useGetWorkspaceMedicinesQuery`; Add button → `/workspace/medicines/new`; edit/delete actions (delete confirm via SweetAlert2 like existing admin screens); empty state with add CTA; 402 response shows expired banner rather than generic error.
- `MedicineFormScreen.jsx`: uses `MedicineForm` with workspace create/update mutations and `ImageUploadField`; fields name, brand, category, price, countInStock, description, image; validation errors shown; redirect to `/workspace/medicines` on success.
- `Orders.jsx`: list with buyer name/email, total, paid/delivered badges (reuse `StatusBadge`); detail view showing items + shipping address; Deliver button when `isDelivered` false; calls deliver mutation and shows toast.
- `Staff.jsx`: owner only (route hidden for staff; backend enforces); list memberships with role/status/email; invite form (email) showing `inviteUrl` when the API returns it with a copy button; remove button with confirm (not for owner); seat usage shown ("2 / 5 seats").
- `Billing.jsx`: shows plan, subscription status, trial/period end date, usage vs limits, Renew button → `useRenewBillingMutation()` then submit/redirect using the same AamarPay flow pattern as the order payment screen (inspect `OrderScreen.jsx`/`PaymentScreen.jsx` and reuse the redirect mechanism); payment history table (date, amount, status); pending/failed/success states clear and retry path present. Read `?status=` query param on return to show success/failed toast.
- `cartSlice.js`: `addToCart` remains; add helper `cartOrgId(state) => state.cartItems[0]?.org?._id || state.cartItems[0]?.org || null` in `utils/cartUtils.js`. Before dispatching `addToCart` from medicine details/card, UI checks existing cart org: if different, SweetAlert2 confirm "Your cart contains items from <pharmacy A>. Replace with items from <pharmacy B>?" → on confirm clear cart then add; on cancel do nothing. Persisted cart items from before migration (no org) are treated as replaceable/clearable: if item lacks org, allow replacing (clear first).
- Storefront display: `Medicine.jsx` card shows `med.org?.name`; `MedicineScreenDetails.jsx` shows pharmacy name, contact city/address; cart and checkout show pharmacy name from first item's `org.name`.
- Keep `MedicineForm` working for new fields; no other storefront logic changes.

- [ ] **Step 1: Implement screens and storefront changes per Interfaces**

Follow existing admin screen patterns (`MedicineListScreen`, `OrderListScreen`, `MedicineForm`, `ImageUploadField`). Keep layout responsive and state-complete per the spec's Visual direction section.

- [ ] **Step 2: Verify build**

Run: `npm run build --prefix frontend`
Expected: compiled successfully.

- [ ] **Step 3: Commit**

```bash
git add frontend/src/Screens/Workspace frontend/src/index.js frontend/src/components frontend/src/Screens frontend/src/slices/cartSlice.js frontend/src/utils/cartUtils.js
git commit -m "feat: add workspace management screens and single-pharmacy cart"
```

---

### Task 12: Admin org management, retire admin medicine screens, final verification

**Files:**
- Create: `frontend/src/Screens/Admin/OrgListScreen.jsx`
- Create: `frontend/src/Screens/Admin/OrgEditScreen.jsx`
- Modify: `frontend/src/index.js` (add `/admin/orgs`, `/admin/org/:id/edit`; remove `/admin/medicinelist`, `/admin/med/:id/edit`, `/admin/med/:id/create` and their imports)
- Delete: `frontend/src/Screens/Admin/MedicineListScreen.jsx`, `frontend/src/Screens/Admin/MedicineCreateScreen.jsx`, `frontend/src/Screens/Admin/MedicineEditScreen.jsx`
- Modify: `frontend/src/Screens/Admin/OrderListScreen.jsx` (ensure read-only: no deliver action)
- Modify: `frontend/src/Screens/Admin/AdminProfile.jsx` / header admin links (point organization management; remove links to retired medicine screens)
- Modify: `README.md` (features + test/migration scripts + `MONGO_URI_TEST` note)
- Test: run full backend suite; frontend build; rendered checks

**Interfaces:**
- `OrgListScreen.jsx`: `useGetOrgsQuery` table with name/slug, owner name/email, status badge, plan, subscriptionStatus, effective end date, medicine/order counts; actions: Approve (pending only), Suspend (active), Reactivate (suspended), Edit → `/admin/org/:id/edit`. Uses `useUpdateOrgMutation`, invalidates `"Organizations"`.
- `OrgEditScreen.jsx`: loads org via `useGetOrgsQuery` (find by id) or add `getOrgById` endpoint if cleaner; form for `plan`, `subscriptionStatus`, `trialEndsAt` (date input), `currentPeriodEnd` (date input); save via `useUpdateOrgMutation`.
- `OrderListScreen.jsx`: remove any deliver button/action; order details remain viewable.
- Admin nav: replace medicine management link with "Organizations" link (`/admin/orgs`), keeping users/doctors/blood/appointments/requests links.

- [ ] **Step 1: Implement admin org screens and remove retired screens**

Remove admin medicine routes/imports and delete the three files; add `/admin/orgs` and `/admin/org/:id/edit` routes.

- [ ] **Step 2: Run backend tests and frontend build**

Run: `npm test`
Expected: all backend tests PASS (or skipped DB tests with a clear skip when `MONGO_URI_TEST` is unset).
Run: `npm run build --prefix frontend`
Expected: compiled successfully.

- [ ] **Step 3: Rendered verification (design-direction finish gate)**

Start API + frontend (`npm run dev` with a seeded DB, using the migration/seeder). Using the browser tooling, visit at desktop (1440x900) and mobile (390x844):
- `/for-pharmacies` (signed out and signed in, create-pharmacy state + pending state)
- `/workspace` (pending, trial active, expired read-only with renew CTA, suspended)
- `/workspace/medicines`, `/workspace/orders`, `/workspace/staff`, `/workspace/billing` (owner and staff role visibility)
- `/admin/orgs`, `/admin/org/:id/edit`
- storefront `/Medicine`, `/med/:id` (pharmacy name shown), cart single-pharmacy replacement prompt
Check keyboard nav/focus visibility, status not conveyed by color alone, loading/empty/error states, and no horizontal overflow at 390px. Fix failures found and re-run affected checks.

- [ ] **Step 4: Update README**

Add pharmacy workspace/billing to features, `npm test`, `npm run migrate:tenancy`, and `MONGO_URI_TEST` notes.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add admin organization management and retire legacy admin medicine screens"
```

---

## Self-Review

- **Spec coverage:** onboarding, membership/roles, org scoping on medicines/orders, storefront visibility, single-pharmacy cart/order, invites + limits + expiry, billing (trial, renewal, callback, manual admin), pending/suspended/expired rules, upload authorization, migration/seed, admin org controls, retired admin medicine routes/screens, tests, visual/render verification — each mapped to Tasks 1–12.
- **Type consistency:** `requireOrgMember({ roles, allowPending })`, `requireActiveSubscription`, `requireAdminOrOrgMember`, `effectiveEnd`, `isExpired`, `isOrgActive`, `addDays`, `membershipsSummary`, `PLANS` keys, `SubscriptionPayment` fields, header `X-Org-Id` / localStorage `workspaceOrg` are used identically across tasks.
- **Review Focus tests:** each of the five lines is pinned to a test in Tasks 5, 7, 8, 6, 5.
