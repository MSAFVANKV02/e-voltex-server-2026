import { asyncHandler, successResponse } from "../../utils/asyncHandler.js"
import { controllerHandleError } from "../../errors/controllerErrorHandler.js"
import { JobCardBilling } from "../../Models/job-cards/jobCardBillingSchema.js"
import { JobCardWorkStatus } from "../../Models/job-cards/jobCardPrimarySchema.js"
import {
  ensureJobCardExists,
  getLoggedInUserId,
} from "./jobCardUtils.js"
import { calculateSummary, createStatusHistory } from "./jobCardWorkflowService.js"

export const finalizeJobCardBilling = asyncHandler(
  async (req: any, res: any) => {
    try {
      const finalizedBy = getLoggedInUserId(req)
      const { jobCardId } = req.params
      const {
        discountType,
        discountValue,
        taxAmount,
        paidAmount,
        warrantyDetails,
      } = req.body ?? {}

      const jobCard = await ensureJobCardExists(jobCardId)
      const billing = await calculateSummary(
        jobCardId,
        {
          discountType,
          discountValue,
          taxAmount,
          paidAmount,
          warrantyDetails,
        },
        { finalizedBy },
      )

      const previousStatus = jobCard.workStatus

      jobCard.workStatus = JobCardWorkStatus.READY_FOR_DELIVERY
      jobCard.updatedBy = finalizedBy
      await jobCard.save()

      await createStatusHistory({
        jobCard: jobCard._id,
        previousStatus,
        status: JobCardWorkStatus.READY_FOR_DELIVERY,
        updatedBy: finalizedBy,
        currentWorker: jobCard.currentUser,
        remarks: "Final billing completed",
      })

      return successResponse(res, billing, "Billing finalized successfully")
    } catch (error) {
      return controllerHandleError(error, res)
    }
  },
)

export const getJobCardBilling = asyncHandler(async (req: any, res: any) => {
  try {
    const { jobCardId } = req.params

    await ensureJobCardExists(jobCardId)

    const billing = await JobCardBilling.findOne({ jobCard: jobCardId })
      .populate("finalizedBy", "name phone email role employeeId")

    return successResponse(res, billing, "Billing details listed successfully")
  } catch (error) {
    return controllerHandleError(error, res)
  }
})
