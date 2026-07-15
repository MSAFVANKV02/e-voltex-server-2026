import mongoose from "mongoose"
import { asyncHandler, successResponse } from "../../utils/asyncHandler.js"
import { controllerHandleError } from "../../errors/controllerErrorHandler.js"
import { Branch } from "../../Models/branchSchema.js"
import { createPartSlug, Parts } from "../../Models/partsSchema.js"
import { UserRole } from "../../Models/userSchema.js"

const validateObjectId = (id: any, label: string) => {
  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    throw new Error(`Invalid ${label}`)
  }
}

const ensureBranchExists = async (branchId: any) => {
  validateObjectId(branchId, "branch id")

  const branch = await Branch.findById(branchId)

  if (!branch) {
    throw new Error("Branch not found")
  }

  return branch
}

const ensureAuthorizedBranch = async (req: any) => {
  const { branchId } = req.params

  await ensureBranchExists(branchId)

  // Admin users can manage parts for any branch; branch users are locked to
  // the branch id supplied in the API params.
  if (
    req.user?.role === UserRole.ADMIN ||
    req.user?.role === UserRole.SUPER_ADMIN
  ) {
    return branchId
  }

  if (!req.user?.branchId || String(req.user.branchId) !== String(branchId)) {
    const error: any = new Error("You are not authorized for this branch")
    error.statusCode = 403
    throw error
  }

  return branchId
}

const ensureUserCanAccessBranch = async (req: any, branchId: any) => {
  if (
    req.user?.role === UserRole.ADMIN ||
    req.user?.role === UserRole.SUPER_ADMIN
  ) {
    return
  }

  if (!req.user?.branchId || String(req.user.branchId) !== String(branchId)) {
    const error: any = new Error("You are not authorized for this branch")
    error.statusCode = 403
    throw error
  }
}

const normalizeNumber = (value: any, fieldName: string) => {
  const numberValue = Number(value)

  if (!Number.isFinite(numberValue) || numberValue < 0) {
    throw new Error(`${fieldName} must be a valid positive number`)
  }

  return numberValue
}

const escapeRegex = (value: string) => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}
const getQueryFilter = (query) => {
  if (!query) {
    return {}
  }

  if (query.filter) {
    if (typeof query.filter === "string") {
      try {
        return JSON.parse(query.filter)
      } catch {
        throw new Error("Invalid filter format")
      }
    }

    return query.filter
  }

  return query
}
const buildPartPayload = (body: any, branchId: string, createdBy?: string) => {
  const {
    partName,
    partDescription,
    brand,
    supplier,
    purchasePrice,
    sellingPrice,
    labourCharge,
    quantity,
    minimumStock,
  } = body ?? {}

  if (!partName?.toString().trim()) {
    throw new Error("partName required")
  }

  return {
    partName: partName.trim(),
    partDescription: partDescription?.trim(),
    brand: brand?.trim(),
    supplier: supplier?.trim(),
    purchasePrice: normalizeNumber(purchasePrice, "purchasePrice"),
    sellingPrice: normalizeNumber(sellingPrice, "sellingPrice"),
    labourCharge:
      labourCharge === undefined
        ? 0
        : normalizeNumber(labourCharge, "labourCharge"),
    quantity:
      quantity === undefined ? 0 : normalizeNumber(quantity, "quantity"),
    minimumStock:
      minimumStock === undefined
        ? 5
        : normalizeNumber(minimumStock, "minimumStock"),
    branchId,
    createdBy,
  }
}

// =====================================================
// ================= CREATE PART =======================
// =====================================================

export const createPart = asyncHandler(async (req: any, res: any) => {
  try {
    const branchId = await ensureAuthorizedBranch(req)
    const partPayload = buildPartPayload(req.body, branchId, req.user?.id)

    // Part name must be unique inside the same branch.
    const existingPart = await Parts.findOne({
      branchId,
      slug: createPartSlug(partPayload.partName),
    })

    if (existingPart) {
      throw new Error("Part name already exists in this branch")
    }

    const part = await Parts.create(partPayload)

    return successResponse(res, part, "Part created successfully")
  } catch (error: any) {
    return controllerHandleError(error, res)
  }
})

// =====================================================
// ================= GET PARTS =========================
// =====================================================

// export const getAllPartsByBranch = asyncHandler(async (req: any, res: any) => {
//   try {
//     const branchId = await ensureAuthorizedBranch(req)
//     const { keyword, sortBy, sortOrder } = getQueryFilter(req.query)
//     console.log(keyword, sortBy, sortOrder, "keyword, sortBy, sortOrder ")

//     const partsFilter: any = {
//       branchId,
//     }

//     if (keyword?.toString().trim()) {
//       const searchRegex = {
//         $regex: escapeRegex(keyword.toString().trim()),
//         $options: "i",
//       }

//       partsFilter.$or = [{ partName: searchRegex }, { sku: searchRegex }]
//     }

//     const allowedSortFields: any = {
//       partName: "partName",
//       sku: "sku",
//       createdAt: "createdAt",
//     }

//     const sortField = allowedSortFields[sortBy?.toString()] || "createdAt"

//     const sortDirection = sortOrder?.toString() === "asc" ? 1 : -1

//     const parts = await Parts.find(partsFilter).sort({
//       [sortField]: sortDirection,
//     })

//     return successResponse(res, parts, "Parts listed successfully")
//   } catch (error: any) {
//     return controllerHandleError(error, res)
//   }
// })
export const getAllPartsByBranch = asyncHandler(async (req: any, res: any) => {
  try {
    const branchId = await ensureAuthorizedBranch(req)

    const {
      keyword,
      sortBy,
      sortOrder,
      page = 1,
      limit = 10,
    } = getQueryFilter(req.query)
    const currentPage = Number(page) || 1
    const pageLimit = Number(limit) || 10
    const skip = (currentPage - 1) * pageLimit

    const partsFilter: any = {
      branchId,
    }

    // Search
    if (keyword?.toString().trim()) {
      const searchRegex = {
        $regex: escapeRegex(keyword.toString().trim()),
        $options: "i",
      }

      partsFilter.$or = [
        { partName: searchRegex },
        { slug: searchRegex },
        { sku: searchRegex },
        { brand: searchRegex },
        { supplier: searchRegex },
      ]
    }

    // Sort fields whitelist
    const allowedSortFields: Record<string, string> = {
      partName: "partName",
      sku: "sku",
      createdAt: "createdAt",
      purchasePrice: "purchasePrice",
      sellingPrice: "sellingPrice",
      quantity: "quantity",
      brand: "brand",
    }

    const sortField = allowedSortFields[sortBy?.toString()] || "createdAt"

    const sortDirection = sortOrder?.toString() === "asc" ? 1 : -1

    const [parts, totalCount] = await Promise.all([
      Parts.find(partsFilter)
        .sort({
          [sortField]: sortDirection,
        })
        .skip(skip)
        .limit(pageLimit)
        .lean(),

      Parts.countDocuments(partsFilter),
    ])

    return successResponse(
      res,
      {
        parts,
        pagination: {
          page: currentPage,
          limit: pageLimit,
          totalCount,
          totalPages: Math.ceil(totalCount / pageLimit),
          hasMore: currentPage * pageLimit < totalCount,
        },
      },
      "Parts listed successfully",
    )
  } catch (error: any) {
    return controllerHandleError(error, res)
  }
})

export const getPartsByBranch = getAllPartsByBranch

// =====================================================
// ================= GET PART BY ID ====================
// =====================================================

export const getPartById = asyncHandler(async (req: any, res: any) => {
  try {
    const { partId } = req.params

    validateObjectId(partId, "part id")

    const part = await Parts.findById(partId)

    if (!part) {
      throw new Error("Part not found")
    }

    await ensureUserCanAccessBranch(req, part.branchId)

    return successResponse(res, part, "Part details listed successfully")
  } catch (error: any) {
    return controllerHandleError(error, res)
  }
})

// =====================================================
// ================= EDIT PART =========================
// =====================================================

export const editPart = asyncHandler(async (req: any, res: any) => {
  try {
    const branchId = await ensureAuthorizedBranch(req)
    const { partId } = req.params

    validateObjectId(partId, "part id")

    const part = await Parts.findOne({ _id: partId, branchId })

    if (!part) {
      throw new Error("Part not found in this branch")
    }

    if (req.body?.partName !== undefined) {
      if (!req.body.partName?.toString().trim()) {
        throw new Error("partName required")
      }

      // Part name must be unique inside the same branch.
      const existingPart = await Parts.findOne({
        _id: {
          $ne: partId,
        },
        branchId,
        slug: createPartSlug(req.body.partName.toString()),
      })

      if (existingPart) {
        throw new Error("Part name already exists in this branch")
      }
    }

    const editableFields = [
      "partName",
      "partDescription",
      "brand",
      "supplier",
      "purchasePrice",
      "sellingPrice",
      "labourCharge",
      "minimumStock",
    ]

    editableFields.forEach((field) => {
      if (req.body?.[field] !== undefined) {
        const value = req.body[field]

        if (
          [
            "purchasePrice",
            "sellingPrice",
            "labourCharge",
            "minimumStock",
          ].includes(field)
        ) {
          part.set(field, normalizeNumber(value, field))
        } else {
          part.set(field, value?.toString().trim())
        }
      }
    })

    await part.save()

    return successResponse(res, part, "Part edited successfully")
  } catch (error: any) {
    return controllerHandleError(error, res)
  }
})

// =====================================================
// =============== UPDATE PART QTY =====================
// =====================================================

export const updatePartQuantity = asyncHandler(async (req: any, res: any) => {
  try {
    const branchId = await ensureAuthorizedBranch(req)
    const { partId } = req.params
    const { quantity, action } = req.body ?? {}

    validateObjectId(partId, "part id")

    const part = await Parts.findOne({ _id: partId, branchId })

    if (!part) {
      throw new Error("Part not found in this branch")
    }

    const qty = normalizeNumber(quantity, "quantity")

    // action supports stock adjustments. Without action, quantity is replaced.
    if (action === "increment") {
      part.quantity += qty
    } else if (action === "decrement") {
      if (part.quantity - qty < 0) {
        throw new Error("Quantity cannot be less than zero")
      }

      part.quantity -= qty
    } else {
      part.quantity = qty
    }

    await part.save()

    return successResponse(res, part, "Part quantity updated successfully")
  } catch (error: any) {
    return controllerHandleError(error, res)
  }
})

// =====================================================
// ================= DELETE PART =======================
// =====================================================

export const deletePart = asyncHandler(async (req: any, res: any) => {
  try {
    const branchId = await ensureAuthorizedBranch(req)
    const { partId } = req.params

    validateObjectId(partId, "part id")

    const part = await Parts.findOneAndDelete({ _id: partId, branchId })

    if (!part) {
      throw new Error("Part not found in this branch")
    }

    return successResponse(res, { partId }, "Part deleted successfully")
  } catch (error: any) {
    return controllerHandleError(error, res)
  }
})

// =====================================================
// ============== DELETE ALL PARTS =====================
// =====================================================

export const deleteAllParts = asyncHandler(async (req: any, res: any) => {
  try {
    const branchId = await ensureAuthorizedBranch(req)

    const result = await Parts.deleteMany({ branchId })

    return successResponse(
      res,
      {
        deletedCount: result.deletedCount,
      },
      "All branch parts deleted successfully",
    )
  } catch (error: any) {
    return controllerHandleError(error, res)
  }
})
