import { Parts } from "../models/parts-model.js";

export const generatePartSku = async () => {
  const now = new Date();

  const month = now.toLocaleString("en-US", {
    month: "short",
  }).toUpperCase();

  const year = String(now.getFullYear()).slice(-2);

  const count = await Parts.countDocuments();

  const serial = String(count + 1).padStart(4, "0");

  return `PR_${serial}_${month}_${year}`;
};