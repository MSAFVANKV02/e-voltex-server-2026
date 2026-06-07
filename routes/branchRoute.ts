import express from "express";
import { createBranch, updateBranch } from "../Controllers/branchController.js";

const router = express.Router();

// =====================================================
// ================= ATTENDANCE ========================
// =====================================================

router.post("/create-branch", createBranch);

router.put("/update-branch/:branchId", updateBranch);

export default router;
