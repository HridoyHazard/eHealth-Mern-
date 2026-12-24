import express from "express";
const router = express.Router();
import {
  getMedicineById,
  getMedicines,
  createMedicineReview,
} from "../controller/medicineController.js";
import { protect } from "../middleware/authMiddleware.js";

router.route("/").get(getMedicines);
router.route("/:id").get(getMedicineById);
router.route("/:id/reviews").post(protect, createMedicineReview);

export default router;
