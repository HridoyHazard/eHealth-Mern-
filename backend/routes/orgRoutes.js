import express from "express";
import { createOrg, getOrgs, updateOrg } from "../controller/orgController.js";
import { protect, admin } from "../middleware/authMiddleware.js";

const router = express.Router();

router.route("/").post(protect, createOrg).get(protect, admin, getOrgs);
router.route("/:id").put(protect, admin, updateOrg);

export default router;
