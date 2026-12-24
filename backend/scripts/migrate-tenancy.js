import dotenv from "dotenv";
import mongoose from "mongoose";
import { pathToFileURL } from "url";
import connectDB from "../config/db.js";
import { addDays } from "../config/plans.js";
import Organization from "../models/orgModel.js";
import Membership from "../models/membershipModel.js";
import Medicine from "../models/medModel.js";
import Order from "../models/orderModel.js";
import User from "../models/userModel.js";

export async function migrateTenancy() {
  const result = {
    orgId: null,
    createdOrg: false,
    medicinesAssigned: 0,
    ordersAssigned: 0,
    membershipCreated: 0,
  };

  let org = await Organization.findOne({}).sort({ createdAt: 1 });
  if (!org) {
    const owner =
      (await User.findOne({ isAdmin: true }).sort({ createdAt: 1 })) ||
      (await User.findOne({}).sort({ createdAt: 1 }));
    if (!owner) {
      const hasData =
        (await Medicine.countDocuments({})) > 0 ||
        (await Order.countDocuments({})) > 0;
      if (hasData) {
        throw new Error("No user exists to own the default organization");
      }
      return result;
    }
    org = await Organization.create({
      name: "eHealth Pharmacy",
      slug: "ehealth-pharmacy",
      type: "pharmacy",
      status: "active",
      plan: "basic",
      subscriptionStatus: "active",
      currentPeriodEnd: addDays(new Date(), 3650),
      owner: owner._id,
    });
    result.createdOrg = true;
  }

  result.orgId = org._id;

  const medRes = await Medicine.updateMany(
    { org: { $exists: false } },
    { $set: { org: org._id } }
  );
  result.medicinesAssigned = medRes.modifiedCount;

  const orders = await Order.find({ org: { $exists: false } });
  for (const order of orders) {
    const medId = order.orderItems?.[0]?.med;
    const med = medId ? await Medicine.findById(medId) : null;
    const targetOrg = med?.org || org._id;
    await Order.updateOne({ _id: order._id }, { $set: { org: targetOrg } });
    result.ordersAssigned += 1;
  }

  const ownerDoc = await User.findById(org.owner);
  if (ownerDoc) {
    const m = await Membership.updateOne(
      { org: org._id, user: ownerDoc._id },
      {
        $setOnInsert: {
          org: org._id,
          user: ownerDoc._id,
          role: "owner",
          status: "active",
          email: ownerDoc.email,
        },
      },
      { upsert: true }
    );
    result.membershipCreated = m.upsertedCount || 0;
  }

  return result;
}

const isMain =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMain) {
  dotenv.config();
  await connectDB();
  const result = await migrateTenancy();
  console.log("Tenancy migration complete:", JSON.stringify(result));
  await mongoose.disconnect();
}
