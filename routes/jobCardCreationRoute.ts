import express from "express"
import { verifyToken } from "../middlewares/authMiddleWare.js"
import {
  assignJobCard,
  createJobCard,
  deleteJobCard,
  getJobCardById,
  getJobCards,
  getServiceRequestById,
  listServiceRequests,
  startJobCard,
  updateJobCard,
  updateJobCardStatus,
} from "../Controllers/job-card/jobCardController.js"
import {
  addJobCardComplaint,
  deleteJobCardComplaint,
  updateJobCardComplaint,
} from "../Controllers/job-card/jobCardComplaintController.js"
import {
  addJobCardPart,
  deleteJobCardPart,
  updateJobCardPart,
  updateJobCardPartApproval,
} from "../Controllers/job-card/jobCardPartController.js"
import {
  addJobCardLabour,
  deleteJobCardLabour,
  updateJobCardLabour,
} from "../Controllers/job-card/jobCardLabourController.js"
import {
  finalizeJobCardBilling,
  getJobCardBilling,
} from "../Controllers/job-card/jobCardBillingController.js"
import { completeJobCardDelivery } from "../Controllers/job-card/jobCardDeliveryController.js"

const router = express.Router()

router.use(verifyToken)

// =====================================================
// ================= JOB CARD CASE =====================
// =====================================================

router.post("/create", createJobCard)
router.get("/service-requests", listServiceRequests)
router.get("/service-requests/:jobCardId", getServiceRequestById)
router.get("/", getJobCards)
router.get("/:jobCardId", getJobCardById)
router.put("/:jobCardId", updateJobCard)
router.delete("/:jobCardId", deleteJobCard)

// =====================================================
// ============== ASSIGNMENT / STATUS ==================
// =====================================================

router.patch("/:jobCardId/assign", assignJobCard)
router.patch("/:jobCardId/status", updateJobCardStatus)
router.post("/:jobCardId/start", startJobCard)

// =====================================================
// ================= COMPLAINTS ========================
// =====================================================

router.post("/:jobCardId/complaints", addJobCardComplaint)
router.patch("/complaints/:complaintId", updateJobCardComplaint)
router.delete("/complaints/:complaintId", deleteJobCardComplaint)

// =====================================================
// ================= PARTS =============================
// =====================================================

router.post("/:jobCardId/parts", addJobCardPart)
router.patch("/parts/:partId", updateJobCardPart)
router.patch("/parts/:partId/approval", updateJobCardPartApproval)
router.delete("/parts/:partId", deleteJobCardPart)

// =====================================================
// ================= LABOUR ============================
// =====================================================

router.post("/:jobCardId/labour", addJobCardLabour)
router.patch("/labour/:labourId", updateJobCardLabour)
router.delete("/labour/:labourId", deleteJobCardLabour)

// =====================================================
// ================= BILLING ===========================
// =====================================================

router.get("/:jobCardId/billing", getJobCardBilling)
router.put("/:jobCardId/billing/finalize", finalizeJobCardBilling)
router.post("/:jobCardId/delivery", completeJobCardDelivery)

export default router
