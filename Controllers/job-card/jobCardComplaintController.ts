import { asyncHandler, successResponse } from "../../utils/asyncHandler.js"
import { controllerHandleError } from "../../errors/controllerErrorHandler.js"
import { JobCardComplaint } from "../../Models/job-cards/jobCardComplaintSchema.js"
import {
  ensureJobCardExists,
  validateObjectId,
} from "./jobCardUtils.js"

export const addJobCardComplaint = asyncHandler(async (req: any, res: any) => {
  try {
    const { jobCardId } = req.params

    await ensureJobCardExists(jobCardId)

    const complaint = await JobCardComplaint.create({
      ...req.body,
      jobCard: jobCardId,
    })

    return successResponse(res, complaint, "Complaint added successfully")
  } catch (error) {
    return controllerHandleError(error, res)
  }
})

export const updateJobCardComplaint = asyncHandler(
  async (req: any, res: any) => {
    try {
      const { complaintId } = req.params

      validateObjectId(complaintId, "complaint id")

      const complaint = await JobCardComplaint.findByIdAndUpdate(
        complaintId,
        req.body,
        {
          new: true,
          runValidators: true,
        },
      )

      if (!complaint) {
        throw new Error("Complaint not found")
      }

      return successResponse(res, complaint, "Complaint updated successfully")
    } catch (error) {
      return controllerHandleError(error, res)
    }
  },
)

export const deleteJobCardComplaint = asyncHandler(
  async (req: any, res: any) => {
    try {
      const { complaintId } = req.params

      validateObjectId(complaintId, "complaint id")

      const complaint = await JobCardComplaint.findByIdAndDelete(complaintId)

      if (!complaint) {
        throw new Error("Complaint not found")
      }

      return successResponse(res, { complaintId }, "Complaint deleted successfully")
    } catch (error) {
      return controllerHandleError(error, res)
    }
  },
)
