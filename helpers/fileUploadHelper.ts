import fs from "fs";
import path from "path";

// =====================================================
// ========== CREATE DYNAMIC FOLDER ====================
// =====================================================

export const createFolderIfNotExists = (
  category: string
): string => {
  const uploadPath = path.join(
    process.cwd(),
    "public",
    ...category.split("/")
  );

  // =====================================================
  // ============ CREATE FOLDER RECURSIVELY ==============
  // =====================================================

  if (!fs.existsSync(uploadPath)) {
    fs.mkdirSync(uploadPath, {
      recursive: true,
    });
  }

  return uploadPath;
};