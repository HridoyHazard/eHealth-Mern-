import mongoose from "mongoose";

const membershipSchema = mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    org: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
    },
    role: {
      type: String,
      enum: ["owner", "staff"],
      default: "staff",
    },
    status: {
      type: String,
      enum: ["active", "invited"],
      default: "active",
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    inviteToken: {
      type: String,
      select: false,
    },
    inviteExpiresAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

membershipSchema.index({ org: 1, email: 1 }, { unique: true });
membershipSchema.index(
  { org: 1, user: 1 },
  { unique: true, partialFilterExpression: { user: { $type: "objectId" } } }
);
membershipSchema.index({ inviteToken: 1 }, { sparse: true });

const Membership = mongoose.model("Membership", membershipSchema);

export default Membership;
