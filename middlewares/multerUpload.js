import multer from "multer";
import path from "path";

import {
  createFolderIfNotExists,
} from "../helpers/fileUploadHelper.js";

// =====================================================
// ================= FILE FILTER =======================
// =====================================================

const fileFilter = (
  req,
  file,
  cb
) => {
  cb(null, true);
};

// =====================================================
// ================= STORAGE CONFIG ====================
// =====================================================

const storage =
  multer.diskStorage({
    // =====================================================
    // ================= DESTINATION =======================
    // =====================================================

    destination: (
      req,
      file,
      cb
    ) => {
      try {
        // =====================================================
        // ========= GET CATEGORY FROM REQUEST ================
        // =====================================================

        const category =
          req.body.category ||
          "others";

        const uploadPath =
          createFolderIfNotExists(
            category
          );

        cb(
          null,
          uploadPath
        );
      } catch (error) {
        cb(error);
      }
    },

    // =====================================================
    // ================= FILE NAME =========================
    // =====================================================

    filename: (
      req,
      file,
      cb
    ) => {
      const extension =
        path.extname(
          file.originalname
        );

      const uniqueName = `${Date.now()}-${Math.round(
        Math.random() *
          1e9
      )}${extension}`;

      cb(
        null,
        uniqueName
      );
    },
  });

// =====================================================
// ================= MULTER INSTANCE ===================
// =====================================================

export const upload =
  multer({
    storage,
    fileFilter,

    limits: {
      fileSize:
        10 *
        1024 *
        1024,
    },
  });