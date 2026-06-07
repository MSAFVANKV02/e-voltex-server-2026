import express from "express";

import {
  loginAccountWithAttendance,
  logoutWithAttendance,
} from "../Controllers/attendanceController.js";
import { upload, uploadByCategory } from "../middlewares/multerUpload.js";
import { verifyToken } from "../middlewares/authMiddleWare.js";

const router = express.Router();

// =====================================================
// ================= ATTENDANCE ========================
// =====================================================

router.post("/login", loginAccountWithAttendance);
router.post("/logout", verifyToken, logoutWithAttendance);

export default router;
