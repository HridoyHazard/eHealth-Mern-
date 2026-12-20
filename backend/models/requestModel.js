import mongoose from "mongoose";

const requestSchema = mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: "User",
    },
    requestItems: [
      {
        name: { type: String },
        age: { type: String },
        date: { type: Date },
        group: { type: String },
        contact: { type: Number },
        unit: { type: Number },
        hospital: { type: String },
      },
    ],
    availableDonor: [
      {
        number: { type: String },
      }
    ],
    isApproved: {
      type: Boolean,
      required: true,
      default: false,
    },
    ApprovedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

requestSchema.index({ user: 1, createdAt: -1 });
requestSchema.index({ createdAt: -1 });

const RequestBlood = mongoose.model("RequestBlood", requestSchema);

export default RequestBlood;
