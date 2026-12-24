import express from "express";
import { getWorkspaceMe } from "../controller/orgController.js";
import {
  getOrg,
  updateOrg,
  getOverview,
} from "../controller/workspaceOrgController.js";
import {
  listMedicines,
  getMedicine,
  createMedicine,
  updateMedicine,
  deleteMedicine,
} from "../controller/workspaceMedicineController.js";
import {
  listStaff,
  inviteStaff,
  removeStaff,
} from "../controller/workspaceStaffController.js";
import {
  listOrders,
  getOrder,
  deliverOrder,
} from "../controller/workspaceOrderController.js";
import {
  getBilling,
  renewBilling,
  billingCallback,
} from "../controller/workspaceBillingController.js";
import { protect } from "../middleware/authMiddleware.js";
import {
  requireOrgMember,
  requireActiveSubscription,
} from "../middleware/orgMiddleware.js";

const router = express.Router();

router.post("/billing/callback", billingCallback);

router.route("/me").get(protect, getWorkspaceMe);

router
  .route("/org")
  .get(protect, requireOrgMember({ allowPending: true }), getOrg)
  .put(
    protect,
    requireOrgMember({ roles: ["owner"] }),
    requireActiveSubscription,
    updateOrg
  );

router
  .route("/overview")
  .get(protect, requireOrgMember({ allowPending: true }), getOverview);

router
  .route("/medicines")
  .get(protect, requireOrgMember(), listMedicines)
  .post(
    protect,
    requireOrgMember(),
    requireActiveSubscription,
    createMedicine
  );

router
  .route("/medicines/:id")
  .get(protect, requireOrgMember(), getMedicine)
  .put(
    protect,
    requireOrgMember(),
    requireActiveSubscription,
    updateMedicine
  )
  .delete(
    protect,
    requireOrgMember(),
    requireActiveSubscription,
    deleteMedicine
  );

router
  .route("/staff")
  .get(protect, requireOrgMember({ roles: ["owner"] }), listStaff)
  .post(
    protect,
    requireOrgMember({ roles: ["owner"] }),
    requireActiveSubscription,
    inviteStaff
  );

router
  .route("/staff/:membershipId")
  .delete(
    protect,
    requireOrgMember({ roles: ["owner"] }),
    requireActiveSubscription,
    removeStaff
  );

router.route("/orders").get(protect, requireOrgMember(), listOrders);
router.route("/orders/:id").get(protect, requireOrgMember(), getOrder);
router
  .route("/orders/:id/deliver")
  .put(
    protect,
    requireOrgMember(),
    requireActiveSubscription,
    deliverOrder
  );

router
  .route("/billing")
  .get(protect, requireOrgMember({ roles: ["owner"] }), getBilling);
router
  .route("/billing/renew")
  .post(protect, requireOrgMember({ roles: ["owner"] }), renewBilling);

export default router;
