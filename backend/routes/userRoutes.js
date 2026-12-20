import express from "express";
import {
  authUser,
  registerUser,
  logoutUser,
  getUserProfile,
  updateUserProfile,
  getUsers,
  activeUser,
  deleteUser,
  forgetPassword,
  resetPassword,
  getUserById,
  updateUser,
} from "../controller/userController.js";
import { protect, admin } from "../middleware/authMiddleware.js";
import createRateLimiter from "../middleware/rateLimiter.js";

const router = express.Router();

// Brute-force protection for credential endpoints
const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: "Too many attempts. Please try again in a few minutes.",
});

router
  .route("/")
  .post(authLimiter, registerUser)
  .get(protect, admin, getUsers);
router.post("/auth", authLimiter, authUser);
router.post("/logout", logoutUser);
router.post("/forgetpassword", authLimiter, forgetPassword);
router.post("/resetpassword/:id/:token", authLimiter, resetPassword);
router.route("/active/:token").get(activeUser);
router
  .route("/profile")
  .get(protect, getUserProfile)
  .put(protect, updateUserProfile);
router
  .route("/:id")
  .delete(protect, admin, deleteUser)
  .get(protect, admin, getUserById)
  .put(protect, admin, updateUser);

export default router;
