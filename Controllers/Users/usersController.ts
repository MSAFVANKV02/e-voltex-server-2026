import { controllerHandleError } from "../../errors/controllerErrorHandler.js"
import mongoose from "mongoose"
import { Users } from "../../Models/userSchema.js"
import { asyncHandler, successResponse } from "../../utils/asyncHandler.js"
import { getUploadedFilePath } from "../../helpers/filePathHelper.js"

const isMobileFileJsonString = (value: unknown) => {
  if (typeof value !== "string") return false

  try {
    const parsedValue = JSON.parse(value)

    return Boolean(parsedValue?.uri)
  } catch {
    return false
  }
}

// / =====================================================
// ==================== GET ALL USER =====================
// =====================================================

// export const getAllUsersForAdmin = asyncHandler(async (req: any, res: any) => {
//   try {
//     // =====================================================
//     // ================= FIND USER =========================
//     // =====================================================

//     const user = await Users.find().populate("branchId")
//     console.log(user, "user")

//     if (!user) {
//       return res.status(404).json({
//         success: false,
//         message: "Users not found",
//       })
//     }

//     // =====================================================
//     // ================= SUCCESS RESPONSE ==================
//     // =====================================================

//     return successResponse(
//       res,
//       {
//         users: user,
//       },
//       "All Users list has been listed",
//     )
//   } catch (error) {
//     return controllerHandleError(error, res)
//   }
// })
export const getAllUsersForAdmin = asyncHandler(async (req: any, res: any) => {
  try {
    const users = await Users.aggregate([
      {
        $lookup: {
          from: "branches",
          localField: "branchId",
          foreignField: "_id",
          as: "branch",
        },
      },
      {
        $unwind: {
          path: "$branch",
          preserveNullAndEmptyArrays: true,
        },
      },
    ])

    return successResponse(
      res,
      {
        users,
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
      profileImage,
    } = req.body
    // console.log(req.body, "req.body")
    // console.log(req.file, "req.file")

    if (req.mobileFile?.isDeviceLocalUri) {
      return res.status(400).json({
        success: false,
        message:
          "profileImage must be uploaded as multipart form-data. A file:// URI exists only on the mobile device and cannot be stored by the backend.",
      })
    }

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

    const uploadedProfileImage = getUploadedFilePath(req, req.file, true)
    const mobileProfileImage =
      typeof req.mobileFile?.uri === "string" && !req.mobileFile.isDeviceLocalUri
        ? req.mobileFile.uri
        : typeof profileImage === "string" &&
            !isMobileFileJsonString(profileImage)
          ? profileImage
          : null

    user.profileImage =
      uploadedProfileImage || mobileProfileImage || user.profileImage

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
