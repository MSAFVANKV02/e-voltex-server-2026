import {
  asyncHandler,
  successResponse,
} from "../utils/asyncHandler.js";

// =====================================================
// ================= UPLOAD FILE =======================
// =====================================================

export const uploadFiles =
  asyncHandler(
    async (
      req,
      res
    ) => {
      // =====================================================
      // ================= VALIDATION ========================
      // =====================================================

      if (
        !req.files ||
        req.files.length ===
          0
      ) {
        return res
          .status(400)
          .json({
            success: false,
            message:
              "No files uploaded",
          });
      }

      // =====================================================
      // ================= CATEGORY ==========================
      // =====================================================

      const category =
        req.body.category ||
        "others";

      // =====================================================
      // ================= FORMAT RESPONSE ==================
      // =====================================================

      const uploadedFiles =
        req.files.map(
          (file) => ({
            originalName:
              file.originalname,

            fileName:
              file.filename,

            mimeType:
              file.mimetype,

            size:
              file.size,

            url: `/public/${category}/${file.filename}`,
          })
        );

      // =====================================================
      // ================= SUCCESS RESPONSE ==================
      // =====================================================

      return successResponse(
        res,
        uploadedFiles,
        "Files uploaded successfully"
      );
    }
  );