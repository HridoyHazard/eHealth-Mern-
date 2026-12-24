import mongoose from "mongoose";

const orgSchema = mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Organization name is required"],
      trim: true,
      maxlength: [120, "Organization name cannot exceed 120 characters"],
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    type: {
      type: String,
      enum: ["pharmacy"],
      default: "pharmacy",
    },
    contact: {
      phone: { type: String, default: "" },
      address: { type: String, default: "" },
      city: { type: String, default: "" },
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "active", "suspended"],
      default: "pending",
    },
    plan: {
      type: String,
      enum: ["trial", "basic"],
      default: "trial",
    },
    subscriptionStatus: {
      type: String,
      enum: ["trialing", "active", "expired"],
      default: "trialing",
    },
    trialEndsAt: {
      type: Date,
      default: null,
    },
    currentPeriodEnd: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

orgSchema.index({ status: 1 });

const Organization = mongoose.model("Organization", orgSchema);

export default Organization;
