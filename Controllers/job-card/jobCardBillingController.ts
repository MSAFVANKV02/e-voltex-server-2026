import { asyncHandler, successResponse } from "../../utils/asyncHandler.js"
import { controllerHandleError } from "../../errors/controllerErrorHandler.js"
import { JobCardBilling } from "../../Models/job-cards/jobCardBillingSchema.js"
import { JobCardPart } from "../../Models/job-cards/jobCardPartSchema.js"
import { JobCardLabour } from "../../Models/job-cards/jobCardLabourSchema.js"
import { JobCardWorkStatus } from "../../Models/job-cards/jobCardPrimarySchema.js"
import { JobCardStatusHistory } from "../../Models/job-cards/jobCardStatusHistorySchema.js"
import {
  ensureJobCardExists,
  getLoggedInUserId,
} from "./jobCardUtils.js"

const sum = (items: any[], key: string) =>
  items.reduce((total, item) => total + (Number(item[key]) || 0), 0)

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
      const [parts, labour] = await Promise.all([
        JobCardPart.find({ jobCard: jobCardId }),
        JobCardLabour.find({ jobCard: jobCardId }),
      ])

      const billing =
        (await JobCardBilling.findOne({ jobCard: jobCardId })) ||
        new JobCardBilling({ jobCard: jobCardId })

      billing.partsTotal = sum(parts, "totalPrice")
      billing.labourTotal = sum(labour, "charge")
      billing.discountType = discountType ?? billing.discountType
      billing.discountValue = discountValue ?? billing.discountValue
      billing.taxAmount = taxAmount ?? billing.taxAmount
      billing.paidAmount = paidAmount ?? billing.paidAmount
      billing.warrantyDetails = warrantyDetails ?? billing.warrantyDetails
      billing.finalizedBy = finalizedBy
      billing.finalizedAt = new Date()

      await billing.save()

      const previousStatus = jobCard.workStatus

      jobCard.workStatus = JobCardWorkStatus.READY_FOR_DELIVERY
      jobCard.updatedBy = finalizedBy
      await jobCard.save()

      await JobCardStatusHistory.create({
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
