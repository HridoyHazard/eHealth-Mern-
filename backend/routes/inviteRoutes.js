import express from "express";
import { acceptInvite } from "../controller/workspaceStaffController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.route("/:token/accept").post(protect, acceptInvite);

export default router;
