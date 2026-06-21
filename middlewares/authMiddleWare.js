import jwt from "jsonwebtoken"
import mongoose from "mongoose"
import { controllerHandleError } from "../errors/controllerErrorHandler.js"
import { Users } from "../Models/userSchema.js"

// =====================================================
// ================= VERIFY TOKEN ======================
// =====================================================

export const verifyToken = async (req, res, next) => {
  try {
    // ==========================================
    // ========= GET TOKEN ======================
    // ==========================================

    const token =
      req.cookies.auth_token || req.headers.authorization?.split(" ")[1]

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized access",
      })
    }

    // ==========================================
    // ========= VERIFY JWT =====================
    // ==========================================

    const decoded = jwt.verify(token, process.env.JWT_SECRET)

    // ==========================================
    // ===== ATTACH USER TO REQUEST =============
    // ==========================================

    req.user = {
      id: decoded.id,
      role: decoded.role,
      branchId: decoded.branchId,
    }

    if (!req.user.id) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized access",
      })
    }

    const userId = req.user.id

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(401).json({
        success: false,
        message: "Invalid token user",
      })
    }

    const user = await Users.findById(userId)

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User not found",
      })
    }

    next()
  } catch (error) {
    return controllerHandleError(error, res)

    // return res.status(401).json({
    //   success: false,
    //   message:
    //     "Invalid or expired token",
    // });
  }
}

// =====================================================
// ================= VERIFY TOKEN ======================
// =====================================================

export const adminMiddleware = async (req, res, next) => {
  try {
    // ==========================================
    // ========= GET TOKEN ======================
    // ==========================================

    const token =
      req.cookies.auth_token || req.headers.authorization?.split(" ")[1]

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized access",
      })
    }

    // ==========================================
    // ========= VERIFY JWT =====================
    // ==========================================

    const decoded = jwt.verify(token, process.env.JWT_SECRET)

    // ==========================================
    // ===== ATTACH USER TO REQUEST =============
    // ==========================================

    req.user = {
      id: decoded.id,
      role: decoded.role,
      branchId: decoded.branchId,
    }

    if (
      (!req.user.id && req.user.role !== "ADMIN") ||
      req.user.role !== "SUPER_ADMIN"
    ) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized access",
      })
    }

    const userId = req.user.id

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(401).json({
        success: false,
        message: "Invalid token user",
      })
    }

    const user = await Users.findById(userId)

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User not found",
      })
    }

    next()
  } catch (error) {
    return controllerHandleError(error, res)

    // return res.status(401).json({
    //   success: false,
    //   message:
    //     "Invalid or expired token",
    // });
  }
}
