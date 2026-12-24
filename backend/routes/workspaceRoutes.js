import express from "express";
import { getWorkspaceMe } from "../controller/orgController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.route("/me").get(protect, getWorkspaceMe);

export default router;
