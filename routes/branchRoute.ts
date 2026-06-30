import express from "express"
import {
  createBranch,
  getAllBranchesForAdmin,
  getBranchesById,
  updateBranch,
} from "../Controllers/branch/branchController.js"
import { adminMiddleware } from "../middlewares/authMiddleWare.js"

const router = express.Router()

// =====================================================
// ================= BRANCH CREATION ===================
// =====================================================

router.post("/create-branch", adminMiddleware, createBranch)

router.put("/update-branch/:branchId", adminMiddleware, updateBranch)

router.get("/all", adminMiddleware, getAllBranchesForAdmin)

router.get("/:id", adminMiddleware, getBranchesById)

export default router
