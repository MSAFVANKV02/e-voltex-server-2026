import { asyncHandler, successResponse } from "../../utils/asyncHandler.js"
import { controllerHandleError } from "../../errors/controllerErrorHandler.js"
import { JobCardPart } from "../../Models/job-cards/jobCardPartSchema.js"
import { PartApprovalStatus } from "../../Models/job-cards/jobCardEnums.js"
import {
  getLoggedInUserId,
  validateObjectId,
} from "./jobCardUtils.js"
import { addPartToJobCard } from "./jobCardWorkflowService.js"

export const addJobCardPart = asyncHandler(async (req: any, res: any) => {
  try {
    const addedBy = getLoggedInUserId(req)
    const { jobCardId } = req.params

    const part = await addPartToJobCard(jobCardId, req.body, addedBy)

    return successResponse(res, part, "Part added successfully")
  } catch (error) {
    return controllerHandleError(error, res)
  }
})

export const updateJobCardPart = asyncHandler(async (req: any, res: any) => {
  try {
    const { partId } = req.params

    validateObjectId(partId, "part id")

    const part = await JobCardPart.findById(partId)

    if (!part) {
      throw new Error("Part not found")
    }

    Object.assign(part, req.body)
    await part.save()

    return successResponse(res, part, "Part updated successfully")
  } catch (error) {
    return controllerHandleError(error, res)
  }
})

export const updateJobCardPartApproval = asyncHandler(
  async (req: any, res: any) => {
    try {
      const { partId } = req.params
      const { approvalStatus } = req.body ?? {}

      validateObjectId(partId, "part id")

      if (!Object.values(PartApprovalStatus).includes(approvalStatus)) {
        return res.status(400).json({
          success: false,
          message: "Invalid approvalStatus",
        })
      }

      const part = await JobCardPart.findByIdAndUpdate(
        partId,
        { approvalStatus },
        { new: true, runValidators: true },
      )

      if (!part) {
        throw new Error("Part not found")
      }

      return successResponse(res, part, "Part approval updated successfully")
    } catch (error) {
      return controllerHandleError(error, res)
    }
  },
)

export const deleteJobCardPart = asyncHandler(async (req: any, res: any) => {
  try {
    const { partId } = req.params

    validateObjectId(partId, "part id")

    const part = await JobCardPart.findByIdAndDelete(partId)

    if (!part) {
      throw new Error("Part not found")
    }

    return successResponse(res, { partId }, "Part deleted successfully")
  } catch (error) {
    return controllerHandleError(error, res)
  }
})
