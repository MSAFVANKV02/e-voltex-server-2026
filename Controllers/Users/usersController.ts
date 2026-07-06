import { controllerHandleError } from "../../errors/controllerErrorHandler.js"
import mongoose from "mongoose"
import { Users } from "../../Models/userSchema.js"
import { asyncHandler, successResponse } from "../../utils/asyncHandler.js"

// / =====================================================
// ==================== GET ALL USER =====================
// =====================================================

export const getAllUsersForAdmin = asyncHandler(async (req: any, res: any) => {
  try {
    // =====================================================
    // ================= FIND USER =========================
    // =====================================================

    const user = await Users.find()

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Users not found",
      })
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
    )
  } catch (error) {
    return controllerHandleError(error, res)
  }
})

// / =====================================================
// ==================== GET USER BY ID =====================
// =====================================================

export const getUsersByIdController = asyncHandler(
  async (req: any, res: any) => {
    console.log("USER ID:", req.params.userId)
    try {
      // =====================================================
      // ================= FIND USER =========================
      // =====================================================

      const { userId } = req.params

      if (!mongoose.Types.ObjectId.isValid(userId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid user id",
        })
      }

      const user = await Users.findById(userId)

      if (!user) {
        return res.status(404).json({
          success: false,
          message: "Users not found",
        })
      }

      // =====================================================
      // ================= SUCCESS RESPONSE ==================
      // =====================================================

      return successResponse(
        res,
        {
          users: user,
        },
        "success",
      )
    } catch (error) {
      return controllerHandleError(error, res)
    }
  },
)

export const updateUserController = asyncHandler(async (req: any, res: any) => {
  try {
    const { userId } = req.params

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user id",
      })
    }

    const {
      name,
      email,
      phone,
      role,
      subRole,
      branchId,
      bloodType,
      location,
      status,
    } = req.body

    const user = await Users.findById(userId)

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      })
    }

    user.name = name ?? user.name
    user.email = email ?? user.email
    user.phone = phone ?? user.phone
    user.role = role ?? user.role
    user.subRole = subRole ?? user.subRole
    user.branchId = branchId || null
    user.bloodType = bloodType ?? user.bloodType
    user.status = status ?? user.status

    if (location) {
      user.location = {
        address: location.address || "",
        lat: location.lat || 0,
        lng: location.lng || 0,
      }
    }

    await user.save()

    return successResponse(
      res,
      {
        user,
      },
      "User updated successfully",
    )
  } catch (error) {
    return controllerHandleError(error, res)
  }
})
