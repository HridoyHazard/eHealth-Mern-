import dotenv from "dotenv";
dotenv.config();
process.env.JWT_SECRET ||= "test-secret";

import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import supertest from "supertest";
import { MongoMemoryServer } from "mongodb-memory-server";
import User from "../models/userModel.js";

let memoryServer = null;

// MONGO_URI_TEST when provided; otherwise an isolated in-memory MongoDB.
export const hasTestDb = true;

export async function connectTestDb() {
  if (mongoose.connection.readyState !== 0) return;
  let uri = process.env.MONGO_URI_TEST;
  if (!uri) {
    memoryServer = await MongoMemoryServer.create({
      instance: { launchTimeout: 60000 },
    });
    uri = memoryServer.getUri();
  }
  await mongoose.connect(uri);
}

export async function closeTestDb() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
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
