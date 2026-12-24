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
  assert.equal(
    effectiveEnd({ plan: "basic", trialEndsAt: trialEnd, currentPeriodEnd: periodEnd }).getTime(),
    periodEnd.getTime()
  );
  assert.equal(effectiveEnd({ plan: "trial", trialEndsAt: null }), null);
});

test("isExpired is true at the exact end boundary and when no end exists", () => {
  const now = new Date("2027-01-10T00:00:00Z");
  assert.equal(isExpired({ plan: "basic", currentPeriodEnd: now }, now), true);
  assert.equal(isExpired({ plan: "basic", currentPeriodEnd: addDays(now, 1) }, now), false);
  assert.equal(isExpired({ plan: "trial", trialEndsAt: null }, now), true);
});

test("isExpired honors a stored subscriptionStatus of expired even with a future date", () => {
  const now = new Date("2027-01-10T00:00:00Z");
  assert.equal(
    isExpired(
      { plan: "basic", subscriptionStatus: "expired", currentPeriodEnd: addDays(now, 10) },
      now
    ),
    true
  );
});

test("isOrgActive requires active status and unexpired subscription", () => {
  const now = new Date("2027-01-10T00:00:00Z");
  const future = addDays(now, 3);
  assert.equal(isOrgActive({ status: "active", plan: "basic", currentPeriodEnd: future }, now), true);
  assert.equal(isOrgActive({ status: "pending", plan: "basic", currentPeriodEnd: future }, now), false);
  assert.equal(isOrgActive({ status: "suspended", plan: "basic", currentPeriodEnd: future }, now), false);
  assert.equal(isOrgActive({ status: "active", plan: "basic", currentPeriodEnd: now }, now), false);
});
