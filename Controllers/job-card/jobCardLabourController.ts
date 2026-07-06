import { asyncHandler, successResponse } from "../../utils/asyncHandler.js"
import { controllerHandleError } from "../../errors/controllerErrorHandler.js"
import { JobCardLabour } from "../../Models/job-cards/jobCardLabourSchema.js"
import {
  ensureJobCardExists,
  ensureUserExists,
  validateObjectId,
} from "./jobCardUtils.js"

export const addJobCardLabour = asyncHandler(async (req: any, res: any) => {
  try {
    const { jobCardId } = req.params
    const { assignedTo } = req.body ?? {}

    await ensureJobCardExists(jobCardId)

    if (assignedTo) {
      await ensureUserExists(assignedTo, "assigned user")
    }

    const labour = await JobCardLabour.create({
      ...req.body,
      jobCard: jobCardId,
    })

    return successResponse(res, labour, "Labour work added successfully")
  } catch (error) {
    return controllerHandleError(error, res)
  }
})

export const updateJobCardLabour = asyncHandler(async (req: any, res: any) => {
  try {
    const { labourId } = req.params
    const { assignedTo } = req.body ?? {}

    validateObjectId(labourId, "labour id")

    if (assignedTo) {
      await ensureUserExists(assignedTo, "assigned user")
    }

    const labour = await JobCardLabour.findByIdAndUpdate(labourId, req.body, {
      new: true,
      runValidators: true,
    })

    if (!labour) {
      throw new Error("Labour work not found")
    }

    return successResponse(res, labour, "Labour work updated successfully")
  } catch (error) {
    return controllerHandleError(error, res)
  }
})

export const deleteJobCardLabour = asyncHandler(async (req: any, res: any) => {
  try {
    const { labourId } = req.params

    validateObjectId(labourId, "labour id")

    const labour = await JobCardLabour.findByIdAndDelete(labourId)

    if (!labour) {
      throw new Error("Labour work not found")
    }

    return successResponse(res, { labourId }, "Labour work deleted successfully")
  } catch (error) {
    return controllerHandleError(error, res)
  }
})
