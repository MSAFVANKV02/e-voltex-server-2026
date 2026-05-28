import express from "express";

import {
  activateAccount,
  getActivationStatus,
  loginAccountUser,
  registerAccountUser,
} from "../Controllers/authController.js";

// import { uploadFile } from "../middlewares/multerUpload.js";

const router = express.Router();

// =====================================================
// ================= REGISTER ==========================
// =====================================================

router.post(
  "/register",

  //   uploadFile("users/profile").single("profileImage"),

  registerAccountUser,
);

// =====================================================
// ================= LOGIN =============================
// =====================================================

router.post("/login", loginAccountUser);

// router.get("/activate-account/:userId", activateAccount);
router.post("/activate-account/:token", activateAccount);
router.get("/activate-account/:token", getActivationStatus);

export default router;
