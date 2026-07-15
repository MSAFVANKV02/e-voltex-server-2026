import express from "express"
import { verifyToken } from "../middlewares/authMiddleWare.js"
import {
  createPart,
  deleteAllParts,
  deletePart,
  editPart,
  getAllPartsByBranch,
  getPartById,
  getPartsByBranch,
  updatePartQuantity,
} from "../Controllers/parts/partController.js"

const router = express.Router()

router.use(verifyToken)

// =====================================================
// ================= BRANCH PARTS ======================
// =====================================================

router.post("/:branchId/create", createPart)
router.get("/branch/:branchId", getAllPartsByBranch)
router.get("/details/:partId", getPartById)
router.get("/:branchId", getPartsByBranch)
router.put("/:branchId/:partId", editPart)
router.patch("/:branchId/:partId/quantity", updatePartQuantity)
router.delete("/:branchId/:partId", deletePart)
router.delete("/:branchId", deleteAllParts)

export default router
