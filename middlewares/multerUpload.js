import multer from "multer";
import path from "path";
import fs from "fs";

import { createFolderIfNotExists } from "../helpers/fileUploadHelper.js";

// =====================================================
// ================= FILE FILTER =======================
// =====================================================

const fileFilter = (req, file, cb) => {
  cb(null, true);
};

// =====================================================
// ================= STORAGE CONFIG ====================
// =====================================================

const storage = multer.diskStorage({
  // =====================================================
  // ================= DESTINATION =======================
  // =====================================================

  destination: (req, file, cb) => {
    try {
      console.log(req.body, "multer body");

      const imgPath = req.body.imgPath || "others";

      const uploadPath = createFolderIfNotExists(imgPath);

      cb(null, uploadPath);
    } catch (error) {
      cb(error);
    }
  },

  // =====================================================
  // ================= FILE NAME =========================
  // =====================================================

  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname);

    const uniqueName = `${Date.now()}-${Math.round(
      Math.random() * 1e9,
    )}${extension}`;

    cb(null, uniqueName);
  },
});

// =====================================================
// ================= MULTER INSTANCE ===================
// =====================================================

export const upload = multer({
  storage,
  fileFilter,

  limits: {
    fileSize: 10 * 1024 * 1024,
  },
});

const uploadToMemory = multer({
  storage: multer.memoryStorage(),
  fileFilter,

  limits: {
    fileSize: 10 * 1024 * 1024,
  },
});

const getUniqueFileName = (originalName = "", mimeType = "") => {
  const extension = path.extname(originalName) || getExtensionFromMimeType(mimeType);

  return `${Date.now()}-${Math.round(Math.random() * 1e9)}${extension}`;
};

const saveBufferFile = (req, file) => {
  if (!file?.buffer) return file;

  const imgPath = req.body.imgPath || "others";
  const uploadPath = createFolderIfNotExists(imgPath);
  const filename = getUniqueFileName(file.originalname, file.mimetype);
  const filePath = path.join(uploadPath, filename);

  fs.writeFileSync(filePath, file.buffer);

  return {
    fieldname: file.fieldname,
    originalname: file.originalname,
    encoding: file.encoding,
    mimetype: file.mimetype,
    destination: uploadPath,
    filename,
    path: filePath,
    size: file.size,
  };
};

const getMobileFileObject = (fieldValue) => {
  if (!fieldValue) return null;

  if (typeof fieldValue === "object") {
    return fieldValue;
  }

  if (typeof fieldValue !== "string") {
    return null;
  }

  try {
    const parsedValue = JSON.parse(fieldValue);

    return typeof parsedValue === "object" ? parsedValue : null;
  } catch {
    return null;
  }
};

const getExtensionFromMimeType = (mimeType) => {
  if (!mimeType || typeof mimeType !== "string") return "";

  const extension = mimeType.split("/")[1]?.split(";")[0];

  return extension ? `.${extension.replace("jpeg", "jpg")}` : "";
};

const saveBase64MobileFile = (req, mobileFile, fieldName) => {
  const dataUriMatch = mobileFile.uri?.match(
    /^data:([^;]+);base64,(.+)$/i,
  );

  if (!dataUriMatch) return null;

  const [, mimeType, base64Data] = dataUriMatch;
  const imgPath = req.body.imgPath || "others";
  const uploadPath = createFolderIfNotExists(imgPath);
  const filename = getUniqueFileName(mobileFile.name, mimeType);
  const filePath = path.join(uploadPath, filename);
  const buffer = Buffer.from(base64Data, "base64");

  if (buffer.length > 10 * 1024 * 1024) {
    throw new multer.MulterError("LIMIT_FILE_SIZE", fieldName);
  }

  fs.writeFileSync(filePath, buffer);

  return {
    fieldname: fieldName,
    originalname: mobileFile.name || filename,
    encoding: "7bit",
    mimetype: mobileFile.type || mimeType,
    destination: uploadPath,
    filename,
    path: filePath,
    size: buffer.length,
  };
};

const normalizeMobileUploadField = (req, fieldName) => {
  const mobileFile = getMobileFileObject(req.body?.[fieldName]);

  if (!mobileFile?.uri) return;

  const savedFile = saveBase64MobileFile(req, mobileFile, fieldName);

  if (savedFile) {
    req.file = savedFile;
    return;
  }

  req.mobileFile = {
    fieldName,
    uri: mobileFile.uri,
    name: mobileFile.name,
    type: mobileFile.type,
    isDeviceLocalUri: mobileFile.uri.startsWith("file://"),
  };
};

export const uploadByCategory = (fieldName) => (req, res, next) => {
  uploadToMemory.single(fieldName)(req, res, (error) => {
    if (error) return next(error);

    try {
      if (req.file) {
        req.file = saveBufferFile(req, req.file);
      } else {
        normalizeMobileUploadField(req, fieldName);
      }
    } catch (normalizationError) {
      return next(normalizationError);
    }

    next();
  });
};
