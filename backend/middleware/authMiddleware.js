import jwt from "jsonwebtoken";
import asyncHandler from "../middleware/asyncHandler.js";
import User from "../models/userModel.js";

// Protect routes
const protect = asyncHandler(async (req, res, next) => {
  const token = req.cookies.jwt;

  if (!token) {
    res.status(401);
    throw new Error("Not authorized, please sign in");
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    res.status(401);
    throw new Error("Not authorized, session is invalid or expired");
  }

  const user = await User.findById(decoded.userId);
  if (!user) {
    res.status(401);
    throw new Error("Not authorized, account no longer exists");
  }

  req.user = user;
  next();
});

// Admin middleware
const admin = (req, res, next) => {
  if (req.user && req.user.isAdmin) {
    return next();
  }
  res.status(403);
  return next(new Error("Not authorized as an admin"));
};

export { protect, admin };
