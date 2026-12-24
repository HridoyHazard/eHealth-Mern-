import mongoose from "mongoose";

const subscriptionPaymentSchema = mongoose.Schema(
  {
    org: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
      index: true,
    },
    plan: {
      type: String,
      default: "basic",
    },
    amount: {
      type: Number,
      required: true,
    },
    gateway: {
      type: String,
      default: "aamarpay",
    },
    tranId: {
      type: String,
      required: true,
      unique: true,
    },
    gatewayTxnId: {
      type: String,
      unique: true,
      sparse: true,
    },
    status: {
      type: String,
      enum: ["pending", "paid", "failed"],
      default: "pending",
    },
    paidAt: {
      type: Date,
    },
    extendedUntil: {
      type: Date,
    },
  },
  { timestamps: true }
);

const SubscriptionPayment = mongoose.model(
  "SubscriptionPayment",
  subscriptionPaymentSchema
);

export default SubscriptionPayment;
