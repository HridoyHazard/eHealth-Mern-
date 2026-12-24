export const PLANS = Object.freeze({
  trial: Object.freeze({ price: 0, durationDays: 14, maxMedicines: 25, maxStaff: 2 }),
  basic: Object.freeze({ price: 1000, durationDays: 30, maxMedicines: 500, maxStaff: 5 }),
});

export function addDays(date, days) {
  return new Date(new Date(date).getTime() + days * 24 * 60 * 60 * 1000);
}

export function effectiveEnd(org) {
  return org.plan === "trial" ? org.trialEndsAt || null : org.currentPeriodEnd || null;
}

export function isExpired(org, now = new Date()) {
  if (org.subscriptionStatus === "expired") return true;
  const end = effectiveEnd(org);
  return !end || new Date(end).getTime() <= new Date(now).getTime();
}

export function isOrgActive(org, now = new Date()) {
  return org.status === "active" && !isExpired(org, now);
}
