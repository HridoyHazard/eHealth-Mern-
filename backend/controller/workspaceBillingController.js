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

function gatewayBase() {
  const isSandbox = process.env.AAMARPAY_SANDBOX !== "false";
  return isSandbox
    ? "https://sandbox.aamarpay.com"
    : "https://secure.aamarpay.com";
}

async function verifyGatewayPayment(payment) {
  const { AAMARPAY_STORE_ID, AAMARPAY_SIGNATURE_KEY } = process.env;
  if (!AAMARPAY_STORE_ID || !AAMARPAY_SIGNATURE_KEY) return null;
  const { data } = await axios.get(
    `${gatewayBase()}/api/v1/trxcheck/request.php`,
    {
      params: {
        request_id: payment.tranId,
        store_id: AAMARPAY_STORE_ID,
        signature_key: AAMARPAY_SIGNATURE_KEY,
        type: "json",
      },
      timeout: 15000,
    }
  );
  return data || {};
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
    // Pending rows are hidden by identifier so owners cannot forge callbacks with their ids.
    payments: payments.map((p) => {
      const o = p.toObject();
      if (p.status === "pending") {
        delete o._id;
        delete o.tranId;
        delete o.gatewayTxnId;
      }
      return o;
    }),
  });
});

const renewBilling = asyncHandler(async (req, res) => {
  const {
    AAMARPAY_STORE_ID,
    AAMARPAY_SIGNATURE_KEY,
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
  const endpoint = `${gatewayBase()}/jsonpost.php`;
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
  const { mer_txnid, opt_a } = req.body || {};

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

  if (String(mer_txnid || "") !== payment.tranId) {
    res.status(400);
    throw new Error("Transaction does not match this payment");
  }

  let gateway;
  try {
    gateway = await verifyGatewayPayment(payment);
  } catch (error) {
    res.status(502);
    throw new Error("Unable to verify payment with the gateway");
  }
  if (!gateway) {
    res.status(503);
    throw new Error("AamarPay is not configured on this server");
  }

  const verifiedSuccess =
    gateway.pay_status === "Successful" &&
    Number(gateway.amount) >= payment.amount &&
    (!gateway.mer_txnid || String(gateway.mer_txnid) === payment.tranId);

  const now = new Date();
  let outcome = "failed";

  if (verifiedSuccess) {
    const org = await Organization.findById(payment.org);
    if (!org) {
      res.status(404);
      throw new Error("Organization not found");
    }
    const currentEnd = effectiveEnd(org);
    const start =
      currentEnd && new Date(currentEnd).getTime() > now.getTime()
        ? new Date(currentEnd)
        : now;
    const newEnd = addDays(start, PLANS.basic.durationDays);

    // Claim the pending payment atomically so concurrent callbacks extend only once.
    const gatewayTxnId = gateway.pg_txnid || gateway.mer_txnid;
    const claimed = await SubscriptionPayment.findOneAndUpdate(
      { _id: payment._id, status: "pending" },
      {
        $set: {
          status: "paid",
          paidAt: now,
          extendedUntil: newEnd,
          ...(gatewayTxnId ? { gatewayTxnId: String(gatewayTxnId) } : {}),
        },
      },
      { new: true }
    );

    if (claimed) {
      await Organization.updateOne(
        { _id: org._id },
        {
          $set: {
            plan: "basic",
            subscriptionStatus: "active",
            currentPeriodEnd: newEnd,
          },
        }
      );
      outcome = "paid";
    } else {
      const latest = await SubscriptionPayment.findById(payment._id);
      outcome = latest?.status === "paid" ? "paid" : "failed";
    }
  } else {
    await SubscriptionPayment.updateOne(
      { _id: payment._id, status: "pending" },
      { $set: { status: "failed" } }
    );
  }

  res.redirect(
    303,
    `${baseUrl}/workspace/billing?status=${outcome}&payment=${payment._id}`
  );
});

export { getBilling, renewBilling, billingCallback };
