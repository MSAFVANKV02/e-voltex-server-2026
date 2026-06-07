import express from "express";
import { upload, uploadByCategory } from "../middlewares/multerUpload.js";
import { createSettings } from "../Controllers/settingsController.js";

const router = express.Router();

// =====================================================
// ================= ATTENDANCE ========================
// =====================================================

router.post("/create", createSettings);



export default router;
