import express from "express";

import {
  activateAccount,
  forgotPassword,
  getActivationStatus,
  loginAccountUser,
  registerAccountUser,
  verifyForgotPasswordOtp,
  logoutUser,
  superAdminLoginAccountUser,
} from "../Controllers/authController.js";
import { upload, uploadByCategory } from "../middlewares/multerUpload.js";

const router = express.Router();

// =====================================================
// ================= REGISTER ==========================
// =====================================================

// router.post(
//   "/register",

//   upload.single("profileImage"),

//   registerAccountUser,
// );
router.post("/register", uploadByCategory("profileImage"), registerAccountUser);

// =====================================================
// ================= LOGIN =============================
// =====================================================

router.post("/login", loginAccountUser);
router.post("/admin/login", superAdminLoginAccountUser);

router.post("/forgot-password", forgotPassword);

router.post("/verify-forgot-password-otp", verifyForgotPasswordOtp);

router.post("/logout", logoutUser);

// router.get("/activate-account/:userId", activateAccount);
router.post("/activate-account/:token", activateAccount);
router.get("/activate-account/:token", getActivationStatus);

export default router;
