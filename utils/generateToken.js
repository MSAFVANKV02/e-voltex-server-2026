import jwt from "jsonwebtoken";

// =====================================================
// ================= GENERATE TOKEN ====================
// =====================================================

export const generateToken = (
  payload
) => {
  return jwt.sign(
    payload,
    process.env.JWT_SECRET,
    {
      expiresIn:
        process.env
          .JWT_EXPIRES_IN ||
        "7d",
    }
  );
};