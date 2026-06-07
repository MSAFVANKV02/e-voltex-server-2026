// =====================================================
// =========== GENERATE FILE URL/PATH ==================
// =====================================================

export const getUploadedFilePath = (
  req: any,
  file?: Express.Multer.File | null,
  withOrigin: boolean = false
): string | null => {
  if (!file) return null;

  // =====================================================
  // ============ CLEAN FILE PATH ========================
  // =====================================================

  const cleanPath = `/${file.path
    .replace(process.cwd(), "")
    .replace(/\\/g, "/")
    .replace(/^\/+/, "")}`;

  // =====================================================
  // ============ RETURN WITH ORIGIN =====================
  // =====================================================

  if (withOrigin) {
    return `${req.protocol}://${req.get("host")}${cleanPath}`;
  }

  // =====================================================
  // ============ RETURN RELATIVE PATH ===================
  // =====================================================

  return cleanPath;
};