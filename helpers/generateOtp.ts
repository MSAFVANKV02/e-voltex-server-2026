// =====================================================
// ================= GENERATE OTP ======================
// =====================================================

interface GenerateOtpOptions {
  length?: number;
}

// =====================================================
// ================= OTP GENERATOR =====================
// =====================================================

export const generateOtp = ({
  length = 5,
}: GenerateOtpOptions = {}): string => {
  const min = Math.pow(
    10,
    length - 1
  );

  const max =
    Math.pow(10, length) - 1;

  return Math.floor(
    min +
      Math.random() *
        (max - min + 1)
  ).toString();
};