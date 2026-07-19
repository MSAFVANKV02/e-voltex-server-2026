import mongoose from "mongoose"
import { Branch } from "../../Models/branchSchema.js"
import { UserRole, Users, UserSubRole } from "../../Models/userSchema.js"

import { asyncHandler, successResponse } from "../../utils/asyncHandler.js"
import { controllerHandleError } from "../../errors/controllerErrorHandler.js"

// =====================================================
// ================= CREATE BRANCH =====================
// =====================================================

export const createBranch = asyncHandler(async (req: any, res: any) => {
  const { branchName, managerId, location, locationEnabled, attendanceRadius } =
    req.body ?? {}

  let parsedLocation = location

  if (typeof location === "string") {
    try {
      parsedLocation = JSON.parse(location)
    } catch {
      throw new Error("Invalid location format")
    }
  }

  // =====================================================
  // ================= VALIDATION ========================
  // =====================================================

  const requiredFields = {
    branchName,
  }

  const missingFields = Object.entries(requiredFields)
    .filter(([_, value]) => !value?.toString().trim())
    .map(([key]) => key)

  if (missingFields.length > 0) {
    return res.status(400).json({
      success: false,
      message: `${missingFields.join(", ")} required`,
    })
  }

  // =====================================================
  // ============ BRANCH NAME EXISTS =====================
  // =====================================================

  const existingBranch = await Branch.findOne({
    branchName: {
      $regex: new RegExp(`^${branchName.trim()}$`, "i"),
    },
  })

  if (existingBranch) {
    throw new Error("Branch already exists")
  }

  // =====================================================
  // ============== MANAGER VALIDATION ===================
  // =====================================================

  if (managerId) {
    if (!mongoose.Types.ObjectId.isValid(managerId)) {
      throw new Error("Invalid manager id")
    }

    const manager = await Users.findById(managerId)

    if (!manager) {
      throw new Error("Manager not found")
    }

    if (
      manager.role !== UserRole.ADMIN &&
      manager.role !== UserRole.SUPER_ADMIN &&
      manager.subRole !== UserSubRole.BRANCH_MANAGER
    ) {
      throw new Error("Selected user is not a branch manager")
    }
  }

  // =====================================================
  // ============== LOCATION VALIDATION ==================
  // =====================================================

  if (
    locationEnabled &&
    (!parsedLocation ||
      parsedLocation.lat === undefined ||
      parsedLocation.lng === undefined)
  ) {
    throw new Error("Location latitude and longitude are required")
  }

  // =====================================================
  // ================= CREATE BRANCH =====================
  // =====================================================

  const branch = await Branch.create({
    branchName: branchName.trim(),

    managerId: managerId || null,

    locationEnabled: locationEnabled ?? true,

    attendanceRadius: Number(attendanceRadius) || 100,

    location: {
      address: parsedLocation?.address?.trim() || "",

      lat: Number(parsedLocation?.lat) || 0,

      lng: Number(parsedLocation?.lng) || 0,
    },
  })

  return successResponse(res, branch, "Branch created successfully")
})

// =====================================================
// ================= UPDATE BRANCH =====================
// =====================================================

export const updateBranch = asyncHandler(async (req: any, res: any) => {
  const { branchId } = req.params

  const { branchName, managerId, location, locationEnabled, attendanceRadius } =
    req.body ?? {}

  let parsedLocation = location

  if (typeof location === "string") {
    try {
      parsedLocation = JSON.parse(location)
    } catch {
      throw new Error("Invalid location format")
    }
  }

  // =====================================================
  // ================= VALIDATION ========================
  // =====================================================

  if (!mongoose.Types.ObjectId.isValid(branchId)) {
    throw new Error("Invalid branch id")
  }

  const branch = await Branch.findById(branchId)

  if (!branch) {
    throw new Error("Branch not found")
  }

  // =====================================================
  // ============ DUPLICATE NAME CHECK ===================
  // =====================================================

  if (branchName) {
    const existingBranch = await Branch.findOne({
      _id: {
        $ne: branchId,
      },

      branchName: {
        $regex: new RegExp(`^${branchName.trim()}$`, "i"),
      },
    })

    if (existingBranch) {
      throw new Error("Branch name already exists")
    }

    branch.branchName = branchName.trim()
  }

  // =====================================================
  // ============== MANAGER VALIDATION ===================
  // =====================================================

  if (managerId) {
    if (!mongoose.Types.ObjectId.isValid(managerId)) {
      throw new Error("Invalid manager id")
    }

    const manager = await Users.findById(managerId)

    if (!manager) {
      throw new Error("Manager not found")
    }

    if (
      manager.role !== UserRole.ADMIN &&
      manager.role !== UserRole.SUPER_ADMIN &&
      manager.subRole !== UserSubRole.BRANCH_MANAGER
    ) {
      throw new Error("Selected user is not branch manager")
    }

    branch.managerId = managerId
  }

  // =====================================================
  // ================= UPDATE FIELDS =====================
  // =====================================================

  if (locationEnabled !== undefined) {
    branch.locationEnabled = locationEnabled
  }

  if (attendanceRadius !== undefined) {
    branch.attendanceRadius = Number(attendanceRadius)
  }

  if (parsedLocation) {
    branch.location = {
      address: parsedLocation.address?.trim() || "",

      lat: Number(parsedLocation.lat) || 0,

      lng: Number(parsedLocation.lng) || 0,
    }
  }

  await branch.save()

  return successResponse(res, branch, "Branch updated successfully")
})

// =====================================================
// ================= GET ALL BRANCH =====================
// =====================================================

export const getAllBranchesForAdmin = asyncHandler(
  async (req: any, res: any) => {
    try {
      // =====================================================
      // ================= FIND USER =========================
      // =====================================================

      const branch = await Branch.find().populate(
        "managerId",
        "name email phone role employeeId profileImage",
      )

      if (!branch) {
        return res.status(404).json({
          success: false,
          message: "branches not found",
        })
      }

      // =====================================================
      // ================= SUCCESS RESPONSE ==================
      // =====================================================

      return successResponse(
        res,
        {
          branches: branch,
        },
        "All branches list has been listed",
      )
    } catch (error) {
      return controllerHandleError(error, res)
    }
  },
)

// =====================================================
// ================= GET BRANCH BY ID =====================
// =====================================================

export const getBranchesById = asyncHandler(async (req: any, res: any) => {
  try {
    const { id } = req.params
    // =====================================================
    // ================= FIND USER =========================
    // =====================================================

    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new Error("Invalid manager id")
    }

    const branch = await Branch.findOne({ _id: id }).populate(
      "managerId",
      "name email phone role employeeId profileImage",
    )
    const users = await Users.find({
      role: { $ne: UserRole.SUPER_ADMIN },
    })

    if (!branch) {
      return res.status(404).json({
        success: false,
        message: "branches not found",
      })
    }

    // =====================================================
    // ================= SUCCESS RESPONSE ==================
    // =====================================================

    return successResponse(
      res,
      {
        branch: branch,
        users: users,
      },
      "All branches list has been listed",
    )
  } catch (error) {
    return controllerHandleError(error, res)
  }
})
