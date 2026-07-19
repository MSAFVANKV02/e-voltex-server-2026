import express from "express"
import { verifyToken } from "../middlewares/authMiddleWare.js"
import { controllerHandleError } from "../errors/controllerErrorHandler.js"
import { JobCard } from "../Models/job-cards/jobCardPrimarySchema.js"
import { JobCardComplaint } from "../Models/job-cards/jobCardComplaintSchema.js"
import { JobCardPart } from "../Models/job-cards/jobCardPartSchema.js"
import { JobCardLabour } from "../Models/job-cards/jobCardLabourSchema.js"
import { UserRole } from "../Models/userSchema.js"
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

const hasFullJobCardAccess = (req: any) =>
  req.user?.role === UserRole.ADMIN || req.user?.role === UserRole.SUPER_ADMIN

const denyJobCardWriteAccess = (res: any) =>
  res.status(403).json({
    success: false,
    message: "You do not have access to update this job card",
  })

const findJobCardIdFromRequest = async (req: any) => {
  if (req.params.jobCardId) return req.params.jobCardId

  if (req.params.complaintId) {
    const complaint = await JobCardComplaint.findById(req.params.complaintId).select("jobCard")
    return complaint?.jobCard
  }

  if (req.params.partId) {
    const part = await JobCardPart.findById(req.params.partId).select("jobCard")
    return part?.jobCard
  }

  if (req.params.labourId) {
    const labour = await JobCardLabour.findById(req.params.labourId).select("jobCard")
    return labour?.jobCard
  }

  return null
}

const canUpdateCurrentJobCard = async (req: any, res: any, next: any) => {
  try {
    if (hasFullJobCardAccess(req)) return next()

    const jobCardId = await findJobCardIdFromRequest(req)
    if (!jobCardId) return denyJobCardWriteAccess(res)

    const jobCard = await JobCard.findById(jobCardId).select("currentUser")
    if (!jobCard) {
      return res.status(404).json({
        success: false,
        message: "Job card not found",
      })
    }

    if (String(jobCard.currentUser) !== String(req.user?.id)) {
      return denyJobCardWriteAccess(res)
    }

    next()
  } catch (error) {
    return controllerHandleError(error, res)
  }
}

// =====================================================
// ================= JOB CARD CASE =====================
// =====================================================

router.post("/create", createJobCard)
router.get("/service-requests", listServiceRequests)
router.get("/service-requests/:jobCardId", getServiceRequestById)
router.get("/", getJobCards)
router.get("/:jobCardId", getJobCardById)
router.put("/:jobCardId", canUpdateCurrentJobCard, updateJobCard)
router.delete("/:jobCardId", canUpdateCurrentJobCard, deleteJobCard)

// =====================================================
// ============== ASSIGNMENT / STATUS ==================
// =====================================================

router.patch("/:jobCardId/assign", canUpdateCurrentJobCard, assignJobCard)
router.patch("/:jobCardId/status", canUpdateCurrentJobCard, updateJobCardStatus)
router.post("/:jobCardId/start", canUpdateCurrentJobCard, startJobCard)

// =====================================================
// ================= COMPLAINTS ========================
// =====================================================

router.post("/:jobCardId/complaints", canUpdateCurrentJobCard, addJobCardComplaint)
router.patch("/complaints/:complaintId", canUpdateCurrentJobCard, updateJobCardComplaint)
router.delete("/complaints/:complaintId", canUpdateCurrentJobCard, deleteJobCardComplaint)

// =====================================================
// ================= PARTS =============================
// =====================================================

router.post("/:jobCardId/parts", canUpdateCurrentJobCard, addJobCardPart)
router.patch("/parts/:partId", canUpdateCurrentJobCard, updateJobCardPart)
router.patch("/parts/:partId/approval", canUpdateCurrentJobCard, updateJobCardPartApproval)
router.delete("/parts/:partId", canUpdateCurrentJobCard, deleteJobCardPart)

// =====================================================
// ================= LABOUR ============================
// =====================================================

router.post("/:jobCardId/labour", canUpdateCurrentJobCard, addJobCardLabour)
router.patch("/labour/:labourId", canUpdateCurrentJobCard, updateJobCardLabour)
router.delete("/labour/:labourId", canUpdateCurrentJobCard, deleteJobCardLabour)

// =====================================================
// ================= BILLING ===========================
// =====================================================

router.get("/:jobCardId/billing", getJobCardBilling)
router.put("/:jobCardId/billing/finalize", canUpdateCurrentJobCard, finalizeJobCardBilling)
router.post("/:jobCardId/delivery", canUpdateCurrentJobCard, completeJobCardDelivery)

export default router
