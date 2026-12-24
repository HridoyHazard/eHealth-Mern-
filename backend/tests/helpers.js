import dotenv from "dotenv";
dotenv.config();
process.env.JWT_SECRET ||= "test-secret";

import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import supertest from "supertest";
import User from "../models/userModel.js";

export const hasTestDb = Boolean(process.env.MONGO_URI_TEST);

export async function connectTestDb() {
  if (!hasTestDb) return;
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(process.env.MONGO_URI_TEST);
  }
}

export async function closeTestDb() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
}

export async function clearTestDb() {
  const { collections } = mongoose.connection;
  await Promise.all(Object.values(collections).map((c) => c.deleteMany({})));
}

export async function createUser({
  name = "Test User",
  email,
  password = "password123",
  isAdmin = false,
  isVerified = true,
}) {
  return User.create({ name, email, password, isAdmin, isVerified });
}

export function agentAs(app, user) {
  const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, {
    expiresIn: "1h",
  });
  return supertest.agent(app).set("Cookie", [`jwt=${token}`]);
}
