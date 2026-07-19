import { asyncHandler, successResponse } from "../../utils/asyncHandler.js"
import { controllerHandleError } from "../../errors/controllerErrorHandler.js"
import { getLoggedInUserId } from "./jobCardUtils.js"
import { deliverJobCard } from "./jobCardWorkflowService.js"

export const completeJobCardDelivery = asyncHandler(
  async (req: any, res: any) => {
    try {
      const deliveredBy = getLoggedInUserId(req)
      const delivery = await deliverJobCard(
        req.params.jobCardId,
        req.body,
        deliveredBy,
      )

      return successResponse(res, delivery, "Job card delivered successfully")
    } catch (error) {
      return controllerHandleError(error, res)
    }
  },
)
