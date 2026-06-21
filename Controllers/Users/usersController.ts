// / =====================================================
// ==================== LOGIN USER =====================
// =====================================================

import { controllerHandleError } from "../../errors/controllerErrorHandler.js";
import { Users } from "../../Models/userSchema.js";
import { asyncHandler, successResponse } from "../../utils/asyncHandler.js";

export const getAllUsersForAdmin = asyncHandler(async (req: any, res: any) => {
  try {
    // =====================================================
    // ================= FIND USER =========================
    // =====================================================

    const user = await Users.find();

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Users not found",
      });
    }

    // =====================================================
    // ================= SUCCESS RESPONSE ==================
    // =====================================================

    return successResponse(
      res,
      {
        users: user,
      },
      "All Users list has been listed",
    );
  } catch (error) {
    return controllerHandleError(error, res);
  }
});
