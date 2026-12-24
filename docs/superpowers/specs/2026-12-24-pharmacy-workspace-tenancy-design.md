# Pharmacy Workspace Tenancy — Slice 1 Design

**Date:** 2026-12-24
**Status:** Draft for approval
**Approach:** B — one vertical end to end (pharmacy workspace)

## Intent and why

eHealth is becoming a SaaS where hospitals and pharmacies pay to run their practice on it. Today the app is single-tenant: every account shares one global medicine catalog, any `isAdmin` user can edit all data, and the only money that moves is a patient's order checkout.

This slice turns the pharmacy side into tenant workspaces: a pharmacy signs up, is approved by the platform operator, pays a monthly subscription, invites its staff, manages its own inventory and orders, and sells to patients through the shared storefront. The tenancy layer built here (organization, memberships, role checks, scoping, subscription state) is what the hospital slice reuses next.

## Goals

- A pharmacy owner can self-onboard: create a pharmacy, get approved by the platform operator, start a trial, invite staff, manage own medicines, fulfil own orders, and renew the monthly subscription through AamarPay.
- Strict tenant isolation: pharmacy staff can only read or act on their own pharmacy's medicines, orders, staff and billing.
- Patients keep the storefront: browse medicines across active pharmacies, see which pharmacy sells each item, order from one pharmacy, pay as today, leave reviews.
- Platform super-admin (existing `isAdmin`) approves/suspends pharmacies, views all orgs, and can edit plan and subscription dates manually.
- Existing data and flows keep working after an idempotent migration.

## Non-goals (slice 1)

- Hospital/clinic tenants, doctor portal, staff scheduling, and org-scoping of doctors, appointments, blood donation/requests (these stay platform-managed and shared, unchanged).
- Automated recurring/card billing, invoices/tax, more than one paid plan tier.
- Multi-pharmacy orders (split payment), per-org branding/custom domains, tenant analytics dashboards, platform-admin impersonation, audit logs, data export.
- In-app/email notifications beyond the invite email.
- Order cancellation and stock release on abandoned orders (known existing gap, separate work).

## Anti-goals

- Any cross-tenant read or write path — the worst possible failure.
- Breaking existing patient flows, auth, doctors, blood, or appointment features.
- New runtime dependencies or new architectural layers beyond the existing routes/controllers/models pattern.

## Constraints

- Stack unchanged: React 18 + CRA + RTK Query, Express 4, Mongoose 7, JWT cookie auth, existing upload util, existing Nodemailer util, existing AamarPay config/callback pattern.
- PayPal remains for patient order payments only; pharmacy subscriptions are BDT via AamarPay.
- Isolation tests are required (security-critical). Backend currently has no test framework: add dev-only `supertest` plus Node's built-in `node:test` runner against a disposable database from `MONGO_URI_TEST` (tests skip if unset).
- Migration must be idempotent and safe to run on existing data.

## Approaches considered

- **A — tenant layer across all modules at once.** Consistent model, but largest up-front change and nothing new visible until done.
- **B — pharmacy vertical end to end (chosen).** Tenancy basics applied to the pharmacy domain first; hospital side follows on the same foundation. Fastest route to a billable tenant; some shared pieces get touched again in the hospital slice.
- **C — marketplace listing subscriptions only.** Cheapest, but a pharmacy cannot actually run its practice; rejected.

## Domain model

| Model | Fields | Notes |
| --- | --- | --- |
| `Organization` (new) | `name`, `slug` (unique), `type` (`"pharmacy"` only in this slice), `contact { phone, address, city }`, `owner` (User ref), `status` (`pending` \| `active` \| `suspended`), `plan` (`trial` \| `basic`), `subscriptionStatus` (`trialing` \| `active` \| `expired`), `trialEndsAt`, `currentPeriodEnd`, timestamps | Slug generated from name, unique suffix on collision. |
| `Membership` (new) | `user` (nullable while invited), `org`, `role` (`owner` \| `staff`), `status` (`active` \| `invited`), `email`, `inviteToken` (`select: false`, single-use, 7-day expiry), `inviteExpiresAt`, timestamps | Unique `(org, email)`; unique `(user, org)` when user is set. A user may belong to more than one org. |
| `Medicine` (existing) | add `org` (ref `Organization`, required, indexed) | Reviews stay embedded and need no change. |
| `Order` (existing) | add `org` (ref `Organization`, required, indexed) | All items in an order belong to one pharmacy. Items snapshot unchanged. |
| `SubscriptionPayment` (new) | `org`, `plan`, `amount`, `gateway` (`"aamarpay"`), `gatewayTxnId`, `status` (`pending` \| `paid` \| `failed`), `paidAt`, `extendedUntil`, timestamps | Unique `gatewayTxnId`; makes callbacks idempotent and gives billing history. |
| `User` (existing) | unchanged | `isAdmin` now means platform super-admin. Tenant roles live in `Membership`. |

## Roles and authorization

- **Platform super-admin:** existing `isAdmin`. Manages users, orgs, and the existing doctor/blood/appointment/request admin routes. Approves, suspends, reactivates orgs; edits plan and subscription dates. Cannot mutate tenant medicines or orders.
- **Pharmacy owner:** full workspace access, including staff and billing.
- **Pharmacy staff:** manage the org's medicines and fulfil its orders. No staff or billing access.
- **Patient:** existing users with no active membership. Storefront, cart, orders, reviews, appointments, blood unchanged.

Backend enforcement:

- `protect` stays as is. New `requireOrgMember(...roles)` middleware resolves the caller's active membership for the org identified by the `X-Org-Id` header (defaulting to the caller's only active membership when the header is absent), attaching the org to the request. Non-members get 403.
- Org status `pending` (awaiting platform approval, trial not yet started) → read-only onboarding access: `GET /workspace/me`, `GET /workspace/org`, `GET /workspace/overview` succeed; every other workspace route (medicines, orders, staff, billing, org update) returns 403 "awaiting approval". No trial clock runs.
- Org status `suspended` → 403 for all workspace routes. Subscription past its effective end date → reads allowed, writes rejected with 402 "Subscription expired"; only billing routes stay writable.
- Every tenant query is scoped by the org resolved from the membership, never from a request body or arbitrary param. Objects belonging to another org return 404 (do not confirm their existence).
- Public storefront endpoints only include medicines from orgs that are `active` and not expired.

## Subscription and plans

- Server-side plan table in one constants module (placeholder values, editable in one place):
  - `trial`: 14 days, max 25 medicines, max 2 staff (owner included).
  - `basic`: BDT 1,000 per 30 days, max 500 medicines, max 5 staff (owner included).
- Lifecycle: org created → `pending` (no trial clock); super-admin approves → `active` + `trialing` + `trialEndsAt = now + 14d`. Effective end date = `trialEndsAt` while plan is `trial`, else `currentPeriodEnd`. Past the effective end → `expired` (computed on access; there is no cron in the app). Super-admin can manually set plan, status and dates.
- Renewal (owner only): Billing page → `POST /api/workspace/billing/renew` creates a pending `SubscriptionPayment` and an AamarPay session keyed by a unique `tran_id` with the org/payment referenced in `opt_a`. The public callback validates `pay_status === "Successful"`, amount ≥ plan price, and a matching pending payment; it marks the payment paid, sets plan `basic` + `active`, and sets `currentPeriodEnd = max(now, effectiveEnd) + 30 days`, where `effectiveEnd` is `trialEndsAt` while the org is still in trial. Remaining trial days are preserved, never forfeited. Replayed callbacks for the same transaction do not extend twice.
- Limits enforced server-side on medicine create and staff invite. Seat counting includes `active` memberships and unexpired `invited` memberships; an invite past its 7-day expiry frees its seat and cannot be accepted. Accept re-checks the limit and rejects with a clear error if the org is full.

## API surface

**New — onboarding and identity**

- `POST /api/orgs` (protect) — create a pharmacy org with the caller as owner (`pending`). Public storefront hides it until approved.
- `GET /api/workspace/me` (protect) — caller's memberships with org name/slug/role/status, used by the header and workspace guard.
- `POST /api/invites/:token/accept` (protect) — accept an invite; caller's email must match the invite and the membership becomes active.
- `GET/PUT /api/workspace/org` — current org profile; updates owner-only.

**New — workspace (all `protect` + `requireOrgMember`)**

- `GET/POST /api/workspace/medicines`, `GET/PUT/DELETE /api/workspace/medicines/:id`
- `GET /api/workspace/orders`, `GET /api/workspace/orders/:id`, `PUT /api/workspace/orders/:id/deliver`
- `GET/POST /api/workspace/staff`, `DELETE /api/workspace/staff/:membershipId` (owner only; invite email via existing mail util; when SMTP is not configured and in development the invite link is returned in the response so the flow still works)
- `GET /api/workspace/billing` (usage, limits, dates, payment history), `POST /api/workspace/billing/renew`, `POST /api/workspace/billing/callback` (public, gateway)
- `GET /api/workspace/overview` — small counts for the workspace landing page (medicines, pending orders, expiring subscription).

**New — platform admin**

- `GET /api/orgs` (protect + admin) — all orgs with owner, status, plan, dates, counts.
- `PUT /api/orgs/:id` (protect + admin) — approve/suspend/reactivate, set plan and subscription dates.

**Changed — existing routes**

- `GET /api/meds`, `GET /api/meds/:id` — active, non-expired orgs only; each medicine includes pharmacy `{ _id, name, slug, city }`; optional `?org=<slug>` filter.
- `POST /api/orders` — rejects items spanning multiple orgs; order records the pharmacy `org`. Pricing, stock decrement, promo and payment logic unchanged.
- `POST /api/meds` (admin create/update/delete) — **removed**; tenant medicine management happens only through workspace routes. Existing admin medicine screens are retired.
- `PUT /api/orders/:id/deliver` (admin) — moved to workspace; platform admin order list becomes read-only (`GET /api/orders` still lists all orders).
- `POST /api/upload` — authorization expanded from platform admin only to: platform admin, or an active (non-suspended, non-expired) org member in owner/staff role. Suspended/expired org members get 403/402 like other writes. Keeps the existing image type/size limits.
- Doctors, blood, requests, appointments, auth, reviews — unchanged.

**Reviews:** unchanged; only reachable for medicines currently listed (active, non-expired org).

## Frontend

- **"For pharmacies"** entry on home/header → `/for-pharmacies` (sign in/register, create-pharmacy form) → pending page while `pending`.
- **Workspace** at `/workspace` with nav: Overview, Medicines, Orders, Staff (owner), Billing (owner), Settings (owner).
  - Guard: signed in + active membership; pending org shows "awaiting activation", suspended shows notice, expired shows read-only banner with a Pay now link.
  - Reuses existing screen patterns (`MedicineListScreen`, `MedicineForm`, image upload field, `StatusBadge`, `EmptyState`, `Loader`).
- **Admin:** new `/admin/orgs` list/detail with approve/suspend/plan/date controls. Existing admin medicine create/edit routes removed from the router and nav. Admin order list read-only.
- **Storefront:** medicine cards and detail show pharmacy name; cart is single-pharmacy — adding an item from another pharmacy prompts to replace the cart; cart and checkout show the fulfilling pharmacy.
- **Billing page:** plan, status, effective end date, medicine and staff usage vs limits, Renew button (AamarPay redirect flow following the existing order payment UX), payment history.
- **Header/auth state:** login and profile responses include a memberships summary (org id, name, role, status) so the header can show "My workspace"; org selection is stored in localStorage and sent as `X-Org-Id`.

## Visual direction (workspace)

The app already has a design system in `frontend/src/assets/styles/theme.css` (`--eh-*` tokens: teal primary, orange accent, navy ink, surface/border/semantic colors, radius/shadow scale, Plus Jakarta Sans headings + Inter body, visible focus ring). The workspace extends it rather than introducing a new look:

- **Purpose/audience:** daily pharmacy operations for owners and staff. Quiet, dense, scannable — data tables and status first, marketing flourish none. Reuse `PageHeader`, `StatusBadge`, `EmptyState`, `Loader`, `FormContainer`, existing card/table patterns.
- **Memorable detail:** a persistent subscription state strip in the workspace header (trial days left / active until / expired) that turns into the renew action, so billing is never a surprise.
- **Every screen has defined states:** loading (skeleton/loader), empty (explain + primary action), error (specific message + retry), success (toast + updated data), permission (owner-only tabs hidden/disabled with explanation, suspended/expired banners), partial (pending activation page).
- **Responsive/accessibility:** existing breakpoints; nav collapses on mobile; tables become cards or scroll containers; keyboard-reachable nav with visible focus; status not conveyed by color alone.
- **Billing/payment recovery:** AamarPay renewal has pending/failed/success states with a clear retry path back to checkout.
- **Finish gate:** before calling the UI done, inspect rendered workspace, admin orgs, storefront and billing screens at desktop and mobile widths, exercise the states above, and record what was checked.

## Data migration

`backend/scripts/migrate-tenancy.js` (idempotent; also wired into the seeder for fresh databases):

1. If no `Organization` exists, create "eHealth Pharmacy" (active, `basic`, subscription active with `currentPeriodEnd` ten years out so existing demo data never locks), owned by the first admin user (else the first user).
2. Assign every `Medicine` without `org` to the default org.
3. Assign every `Order` without `org` to the first item's medicine's org (fallback: default org).
4. Ensure the default org owner has an active owner membership.

The seeder creates the same default org and assigns demo medicines to it.

## Security and edge cases

- Object-level authorization on every workspace route; out-of-org objects return 404.
- Invite tokens: random, stored non-selectable, single-use, 7-day expiry, email match enforced on accept.
- Suspended org: workspace access blocked; its medicines hidden from the storefront and rejected in new orders; patients' existing orders and history remain viewable.
- Expired org: workspace read-only except billing; storefront hides its medicines from new orders; patients still see historical orders.
- Deleting a user who owns an org is blocked until ownership is transferred or the org is removed/suspended (exact mechanic left to builder).
- Staff cannot remove the org owner or themselves when they are the last owner; owner cannot be removed by staff.

## Testing

Dev-only `supertest` + `node:test` integration suite against `MONGO_URI_TEST`:

- **Isolation:** member of A gets 404/403 on B's medicine, order, staff and billing resources, including guessed IDs; public list hides pending/suspended/expired orgs; order creation rejects mixed-org carts.
- **Roles:** staff blocked from staff/billing/settings writes; non-member blocked; owner-only actions enforced; pending org read-only (403 on writes); suspended org blocked; expired org writes return 402; org-member image upload allowed, blocked when suspended/expired.
- **Billing and limits:** effective expiry computation; renewal during trial preserves remaining trial days; renewal callback extends once (idempotent), rejects wrong amount or unknown payment; medicine and staff limits enforced, including invited seats and expired-invite release.
- **Migration:** runs twice on seeded data with the same result; all existing medicines and orders get an org.

## Success criteria

1. An owner registers, creates a pharmacy, is approved by the super-admin (trial starts), invites staff (invite link/email), staff accepts and manages medicines. A second pharmacy does the same and sees none of the first's data.
2. Every workspace resource is isolated by org, proven by tests including guessed IDs.
3. Storefront lists active pharmacies' medicines with pharmacy identity; an order belongs to one pharmacy, appears only in that pharmacy's workspace, can be marked delivered by its staff, and the patient sees the status.
4. When a pharmacy's trial/subscription ends or it is suspended, staff writes are rejected, its products cannot be newly ordered, and an AamarPay renewal restores access and extends exactly 30 days once per transaction.
5. Migration keeps existing data usable; auth, doctors, blood and appointments work exactly as before; the seeded demo still works.
6. Super-admin can view all orgs, approve/suspend, and edit plan/dates, and can no longer mutate tenant medicines or deliver tenant orders through platform admin routes.

## Decisions left to the builder

File layout, error message copy, styling and component extraction, route names inside the workspace, pagination for workspace lists (existing lists are unpaginated), whether expiry is recomputed lazily on read or persisted opportunistically, and exact test file organisation.

## My calls made without you

- **One pharmacy per cart/order** (mixing pharmacies prompts a cart reset) — avoids split payments and per-pharmacy fulfilment in one order.
- **No self-serve signup to a paid plan:** approval by the platform operator is manual before the trial starts, matching a B2B SaaS onboarding.
- **Trial and plan numbers** (14 days / 25 medicines / 2 staff; BDT 1,000 / 30 days / 500 medicines / 5 staff) are placeholders kept in one server constants file.
- **Renewal is self-serve via AamarPay** (one-off monthly payment extending 30 days), not automated recurring billing.
- **Admin medicine screens are retired**, not duplicated in two places; tenant medicine management lives only in the workspace.
- **Doctors/appointments/blood stay shared platform features** in this slice rather than becoming tenant data.
- **Pending orgs are read-only** until approved; the trial clock starts at approval, not creation.
- **Renewing during a trial keeps the remaining trial days** and adds 30 days after them (customer-favorable; no forfeited time).
- **Workspace staff can upload medicine images** through the existing upload route (authorization expanded beyond platform admin).
- **Invited-but-unaccepted memberships count as occupied seats** until their 7-day invite expires, which frees the seat.
