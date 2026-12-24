import express from "express";
import { createOrg } from "../controller/orgController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.route("/").post(protect, createOrg);

export default router;
