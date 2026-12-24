import crypto from "crypto";
import asyncHandler from "../middleware/asyncHandler.js";
import User from "../models/userModel.js";
import generateToken from "../utils/generateToken.js";
import SendEmailUtility from "../utils/sendEmailUtility.js";
import axios from "axios";
import jwt from "jsonwebtoken";
import Organization from "../models/orgModel.js";
import Membership from "../models/membershipModel.js";
import { membershipsSummary } from "../utils/memberships.js";

const EMAIL_RE = /^\S+@\S+\.\S+$/;
const CLIENT_URL = () =>
  (process.env.CLIENT_URL || "http://localhost:3000").replace(/\/$/, "");

const isEmailConfigured = () =>
  Boolean(process.env.EMAIL_HOST && process.env.EMAIL_USER && process.env.EMAIL_PASS);

const isChatConfigured = () =>
  Boolean(
    process.env.CHAT_ENGINE_PROJECT_ID &&
      process.env.CHAT_ENGINE_PRIVATE_KEY &&
      process.env.CHAT_ENGINE_PUBLIC_KEY
  );

// Create (or fetch) the matching Chat Engine user when chat is configured.
const ensureChatUser = async (user, secret) => {
  if (!isChatConfigured() || !secret) return null;
  try {
    const { data } = await axios.put(
      "https://api.chatengine.io/users/",
      {
        username: user.email,
        secret,
        email: user.email,
        first_name: user.name,
        last_name: "",
      },
      {
        headers: {
          "PRIVATE-KEY": process.env.CHAT_ENGINE_PRIVATE_KEY,
        },
      }
    );
    return data;
  } catch (error) {
    console.error(
      "[chat] Unable to sync user:",
      error?.response?.data || error.message
    );
    return null;
  }
};

const signPurposeToken = (userId, purpose, expiresIn) =>
  jwt.sign({ userId: String(userId), purpose }, process.env.JWT_SECRET, {
    expiresIn,
  });

// @desc    Auth user & get token
// @route   POST /api/users/auth
// @access  Public
const authUser = asyncHandler(async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");

  if (!email || !password) {
    res.status(400);
    throw new Error("Email and password are required");
  }

  const user = await User.findOne({ email }).select("+password +chatSecret");

  if (!user || !(await user.matchPassword(password))) {
    res.status(401);
    throw new Error("Invalid email or password");
  }

  if (!user.isVerified) {
    res.status(401);
    throw new Error("Please verify your email before signing in");
  }

  let chat = null;
  if (isChatConfigured()) {
    if (!user.chatSecret) {
      user.chatSecret = crypto.randomBytes(24).toString("hex");
      await User.updateOne({ _id: user._id }, { chatSecret: user.chatSecret });
    }
    await ensureChatUser(user, user.chatSecret);
    chat = {
      projectId: process.env.CHAT_ENGINE_PROJECT_ID,
      username: user.email,
      secret: user.chatSecret,
    };
  }

  generateToken(res, user._id);
  res.json({
    _id: user._id,
    name: user.name,
    email: user.email,
    isAdmin: user.isAdmin,
    memberships: await membershipsSummary(user._id),
    ...(chat ? { chat } : {}),
  });
});

// @desc    Request a password reset email
// @route   POST /api/users/forgetpassword
// @access  Public
const forgetPassword = asyncHandler(async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();

  if (!EMAIL_RE.test(email)) {
    res.status(400);
    throw new Error("Please provide a valid email address");
  }

  const user = await User.findOne({ email });

  // Always respond with success to avoid leaking which emails are registered.
  if (user) {
    const token = signPurposeToken(user._id, "reset", "1h");
    const resetUrl = `${CLIENT_URL()}/resetpassword/${user._id}/${token}`;
    await SendEmailUtility(
      email,
      `<p>Hi ${user.name},</p>
       <p>We received a request to reset your eHealth password.</p>
       <p><a href="${resetUrl}">Reset your password</a> (valid for 1 hour).</p>
       <p>If you did not request this, you can safely ignore this email.</p>`,
      "Reset your eHealth password"
    );
  }

  res.status(200).json({
    message: "If that email is registered, a password reset link has been sent.",
  });
});

// @desc    Reset password
// @route   POST /api/users/resetpassword/:id/:token
// @access  Public
const resetPassword = asyncHandler(async (req, res) => {
  const { id, token } = req.params;
  const password = String(req.body.password || "");

  if (password.length < 6) {
    res.status(400);
    throw new Error("Password must be at least 6 characters");
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    res.status(400);
    throw new Error("This reset link is invalid or has expired");
  }

  if (decoded.purpose !== "reset" || String(decoded.userId) !== String(id)) {
    res.status(400);
    throw new Error("This reset link is invalid or has expired");
  }

  const user = await User.findById(id);
  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  user.password = password;
  await user.save();

  res.status(200).json({ message: "Password updated successfully" });
});

// @desc    Register a new user
// @route   POST /api/users
// @access  Public
const registerUser = asyncHandler(async (req, res) => {
  const name = String(req.body.name || "").trim();
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");

  if (!name || !email || !password) {
    res.status(400);
    throw new Error("Name, email and password are required");
  }
  if (!EMAIL_RE.test(email)) {
    res.status(400);
    throw new Error("Please provide a valid email address");
  }
  if (password.length < 6) {
    res.status(400);
    throw new Error("Password must be at least 6 characters");
  }

  const userExists = await User.findOne({ email });
  if (userExists) {
    res.status(400);
    throw new Error("An account with this email already exists");
  }

  const emailEnabled = isEmailConfigured();

  const user = await User.create({
    name,
    email,
    password,
    // Without SMTP configured (local development) the account is usable immediately.
    isVerified: !emailEnabled,
  });

  if (emailEnabled) {
    const token = signPurposeToken(user._id, "activate", "1d");
    user.isToken = token;
    await user.save();

    const activateUrl = `${CLIENT_URL()}/active/${token}`;
    await SendEmailUtility(
      email,
      `<p>Hi ${user.name},</p>
       <p>Thanks for joining eHealth. Please confirm your email address to activate your account.</p>
       <p><a href="${activateUrl}">Activate my account</a> (valid for 24 hours).</p>`,
      "Activate your eHealth account"
    );
  }

  if (isChatConfigured()) {
    const secret = crypto.randomBytes(24).toString("hex");
    user.chatSecret = secret;
    await User.updateOne({ _id: user._id }, { chatSecret: secret });
    await ensureChatUser(user, secret);
  }

  res.status(201).json({
    _id: user._id,
    name: user.name,
    email: user.email,
    isAdmin: user.isAdmin,
    needsVerification: emailEnabled,
    message: emailEnabled
      ? "Account created. Please check your email to activate your account."
      : "Account created successfully. You can sign in now.",
  });
});

// @desc    Activate user account
// @route   GET /api/users/active/:token
// @access  Public
const activeUser = asyncHandler(async (req, res) => {
  const { token } = req.params;

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    res.status(400);
    throw new Error("This activation link is invalid or has expired");
  }

  if (decoded.purpose !== "activate") {
    res.status(400);
    throw new Error("This activation link is invalid or has expired");
  }

  const user = await User.findById(decoded.userId).select("+isToken");
  if (!user || user.isToken !== token) {
    res.status(400);
    throw new Error("This activation link has already been used or is invalid");
  }

  user.isVerified = true;
  user.isToken = undefined;
  await user.save();

  res.status(200).json({ message: "Your account has been verified. You can sign in now." });
});

// @desc    Logout user / clear cookie
// @route   POST /api/users/logout
// @access  Public
const logoutUser = (req, res) => {
  res.cookie("jwt", "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    expires: new Date(0),
  });
  res.status(200).json({ message: "Logged out successfully" });
};

// @desc    Get user profile
// @route   GET /api/users/profile
// @access  Private
const getUserProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);

  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  res.json({
    _id: user._id,
    name: user.name,
    email: user.email,
    isAdmin: user.isAdmin,
    createdAt: user.createdAt,
    memberships: await membershipsSummary(user._id),
  });
});

// @desc    Update user profile
// @route   PUT /api/users/profile
// @access  Private
const updateUserProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);

  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  if (req.body.name) user.name = String(req.body.name).trim();

  if (req.body.email) {
    const email = String(req.body.email).trim().toLowerCase();
    if (!EMAIL_RE.test(email)) {
      res.status(400);
      throw new Error("Please provide a valid email address");
    }
    if (email !== user.email) {
      const exists = await User.findOne({ email, _id: { $ne: user._id } });
      if (exists) {
        res.status(400);
        throw new Error("That email is already in use");
      }
      user.email = email;
    }
  }

  if (req.body.password) {
    if (String(req.body.password).length < 6) {
      res.status(400);
      throw new Error("Password must be at least 6 characters");
    }
    user.password = req.body.password;
  }

  const updatedUser = await user.save();

  res.json({
    _id: updatedUser._id,
    name: updatedUser.name,
    email: updatedUser.email,
    isAdmin: updatedUser.isAdmin,
  });
});

// @desc    Get all users
// @route   GET /api/users
// @access  Private/Admin
const getUsers = asyncHandler(async (req, res) => {
  const users = await User.find({}).sort({ createdAt: -1 });
  res.json(users);
});

// @desc    Delete user
// @route   DELETE /api/users/:id
// @access  Private/Admin
const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }
  if (user.isAdmin) {
    res.status(400);
    throw new Error("Cannot delete an admin user");
  }
  if (String(user._id) === String(req.user._id)) {
    res.status(400);
    throw new Error("You cannot delete your own account");
  }
  if (await Organization.exists({ owner: user._id })) {
    res.status(400);
    throw new Error(
      "This user owns a pharmacy. Remove the pharmacy before deleting the account."
    );
  }

  await Membership.deleteMany({ user: user._id, role: "staff" });
  await User.deleteOne({ _id: user._id });
  res.json({ message: "User removed" });
});

// @desc    Get user by ID
// @route   GET /api/users/:id
// @access  Private/Admin
const getUserById = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }
  res.json(user);
});

// @desc    Update user
// @route   PUT /api/users/:id
// @access  Private/Admin
const updateUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  if (req.body.name) user.name = String(req.body.name).trim();
  if (req.body.email) {
    const email = String(req.body.email).trim().toLowerCase();
    if (!EMAIL_RE.test(email)) {
      res.status(400);
      throw new Error("Please provide a valid email address");
    }
    user.email = email;
  }
  if (typeof req.body.isAdmin === "boolean") {
    user.isAdmin = req.body.isAdmin;
  }

  const updatedUser = await user.save();

  res.json({
    _id: updatedUser._id,
    name: updatedUser.name,
    email: updatedUser.email,
    isAdmin: updatedUser.isAdmin,
  });
});

export {
  authUser,
  forgetPassword,
  resetPassword,
  registerUser,
  logoutUser,
  activeUser,
  getUserProfile,
  updateUserProfile,
  getUsers,
  deleteUser,
  getUserById,
  updateUser,
};
