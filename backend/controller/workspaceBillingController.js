import mongoose from "mongoose";
import axios from "axios";
import { v4 as uuidv4 } from "uuid";
import asyncHandler from "../middleware/asyncHandler.js";
import Membership from "../models/membershipModel.js";
import Medicine from "../models/medModel.js";
import Organization from "../models/orgModel.js";
import SubscriptionPayment from "../models/subscriptionPaymentModel.js";
import { PLANS, addDays, effectiveEnd, isExpired } from "../config/plans.js";

const CLIENT_URL = () =>
  (process.env.CLIENT_URL || "http://localhost:3000").replace(/\/$/, "");

function seatFilter(orgId, now = new Date()) {
  return {
    org: orgId,
    $or: [
      { status: "active" },
      { status: "invited", inviteExpiresAt: { $gt: now } },
    ],
  };
}

const getBilling = asyncHandler(async (req, res) => {
  const [medicines, staff, payments] = await Promise.all([
    Medicine.countDocuments({ org: req.org._id }),
    Membership.countDocuments(seatFilter(req.org._id)),
    SubscriptionPayment.find({ org: req.org._id })
      .sort({ createdAt: -1 })
      .limit(20),
  ]);
  res.json({
    plan: req.org.plan,
    subscriptionStatus: req.org.subscriptionStatus,
    trialEndsAt: req.org.trialEndsAt,
    currentPeriodEnd: req.org.currentPeriodEnd,
    effectiveEnd: effectiveEnd(req.org),
    isExpired: isExpired(req.org),
    usage: { medicines, staff },
    limits: PLANS[req.org.plan],
    payments,
  });
});

const renewBilling = asyncHandler(async (req, res) => {
  const {
    AAMARPAY_STORE_ID,
    AAMARPAY_SIGNATURE_KEY,
    AAMARPAY_SANDBOX,
    SERVER_URL,
  } = process.env;

  if (!AAMARPAY_STORE_ID || !AAMARPAY_SIGNATURE_KEY) {
    res.status(503);
    throw new Error("AamarPay is not configured on this server");
  }

  const payment = await SubscriptionPayment.create({
    org: req.org._id,
    plan: "basic",
    amount: PLANS.basic.price,
    tranId: uuidv4(),
  });

  const serverUrl = (
    SERVER_URL || `http://localhost:${process.env.PORT || 5000}`
  ).replace(/\/$/, "");
  const isSandbox = AAMARPAY_SANDBOX !== "false";
  const endpoint = isSandbox
    ? "https://sandbox.aamarpay.com/jsonpost.php"
    : "https://secure.aamarpay.com/jsonpost.php";
  const callbackUrl = `${serverUrl}/api/workspace/billing/callback`;

  const formData = {
    cus_name: req.user.name,
    cus_email: req.user.email,
    cus_phone: req.org.contact?.phone || "01700000000",
    amount: PLANS.basic.price,
    tran_id: payment.tranId,
    signature_key: AAMARPAY_SIGNATURE_KEY,
    store_id: AAMARPAY_STORE_ID,
    currency: "BDT",
    desc: "eHealth pharmacy subscription (30 days)",
    cus_add1: req.org.contact?.address || "N/A",
    cus_add2: req.org.contact?.city || "",
    cus_city: req.org.contact?.city || "Dhaka",
    cus_country: "Bangladesh",
    opt_a: String(payment._id),
    success_url: callbackUrl,
    fail_url: callbackUrl,
    cancel_url: callbackUrl,
    type: "json",
  };

  const { data } = await axios.post(endpoint, formData);
  if (data.result !== "true") {
    payment.status = "failed";
    await payment.save();
    res.status(502);
    const reason =
      data.reason || data.message || "Payment gateway rejected the request";
    throw new Error(reason);
  }

  res.json(data);
});

const billingCallback = asyncHandler(async (req, res) => {
  const { pay_status, amount, opt_a } = req.body || {};

  if (!mongoose.isValidObjectId(opt_a)) {
    res.status(404);
    throw new Error("Payment not found");
  }
  const payment = await SubscriptionPayment.findById(opt_a);
  if (!payment) {
    res.status(404);
    throw new Error("Payment not found");
  }

  const baseUrl = CLIENT_URL();
  if (payment.status === "paid") {
    return res.redirect(
      303,
      `${baseUrl}/workspace/billing?status=paid&payment=${payment._id}`
    );
  }

  const now = new Date();
  let outcome = "failed";
  if (pay_status === "Successful" && Number(amount) >= payment.amount) {
    const org = await Organization.findById(payment.org);
    if (org) {
      const currentEnd = effectiveEnd(org);
      const start =
        currentEnd && new Date(currentEnd).getTime() > now.getTime()
          ? new Date(currentEnd)
          : now;
      const newEnd = addDays(start, PLANS.basic.durationDays);
      org.plan = "basic";
      org.subscriptionStatus = "active";
      org.currentPeriodEnd = newEnd;
      await org.save();

      payment.status = "paid";
      payment.paidAt = now;
      payment.extendedUntil = newEnd;
      await payment.save();
      outcome = "paid";
    }
  } else if (payment.status === "pending") {
    payment.status = "failed";
    await payment.save();
  }

  res.redirect(
    303,
    `${baseUrl}/workspace/billing?status=${outcome}&payment=${payment._id}`
  );
});

export { getBilling, renewBilling, billingCallback };
