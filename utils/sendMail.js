import transporter from "../config/mailConfig.js";

// =====================================================
// ================= SEND MAIL =========================
// =====================================================

export const sendMail =
  async ({
    emailTo,
    subject,
    template,
    data = {},
  }) => {
    try {
      // =====================================================
      // ================= VALIDATION ========================
      // =====================================================

      if (
        !emailTo
      ) {
        console.log(
          "Email not provided"
        );

        return;
      }

      if (
        !template
      ) {
        throw new Error(
          "Template function is required"
        );
      }

      // =====================================================
      // ================= TEMPLATE HTML =====================
      // =====================================================

      const html =
        template(data);

      // =====================================================
      // ================= SEND MAIL =========================
      // =====================================================

      const mailResponse =
        await transporter.sendMail(
          {
            from: `"${process.env.MAIL_FROM_NAME}" <${process.env.MAIL_FROM_EMAIL}>`,

            to: emailTo,

            subject,

            html,
          }
        );

      console.log(
        "Email sent:",
        mailResponse.messageId
      );

      return mailResponse;
    } catch (
      error
    ) {
      console.error(
        "Mail error:",
        error.message
      );
    }
  };