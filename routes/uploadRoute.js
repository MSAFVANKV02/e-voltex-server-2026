import express from "express";

import { upload } from "../middlewares/multerUpload.js";
import { uploadFiles } from "../Controllers/uploadController.js";

const router = express.Router();

// =====================================================
// ================= UPLOAD FILE =======================
// =====================================================

router.post(
  "/",

  upload.array("files", 20),

  uploadFiles,
);

export default router;
