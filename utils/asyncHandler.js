import { encryptData } from "./cript-data.js";

export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

export const successResponse = (res, data, message = "Success", isEncrypt) => {
  const encryptedData = encryptData(data);

  return res.status(200).json({
    success: true,
    message,
    data: isEncrypt === true ? encryptedData : data,
  });
};
