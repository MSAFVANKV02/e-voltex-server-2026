// =====================================================
// =============== LOGIN SUCCESS TEMPLATE ==============
// =====================================================

export const loginSuccessTemplate = ({
  name,
  loginTime,
  appName = "EV Workshop ERP",
}) => {
  return `
      <div style="font-family: Arial, sans-serif; background:#f5f5f5; padding:40px;">

        <div style="max-width:600px; margin:auto; background:white; border-radius:12px; overflow:hidden; box-shadow:0 0 20px rgba(0,0,0,.08);">

          <div style="background:#1E88E5; padding:30px; text-align:center;">
            <h1 style="color:white; margin:0;">
              ${appName}
            </h1>
          </div>

          <div style="padding:40px;">
            <h2>
              Hello ${name},
            </h2>

            <p>
              Your account was successfully logged in.
            </p>

            <div style="background:#F4F6F8; padding:20px; border-radius:8px; margin:20px 0;">
              <p>
                <strong>Login Time:</strong>
                ${loginTime}
              </p>
            </div>

            <p>
              If this wasn't you, please contact support immediately.
            </p>

            <div style="margin-top:30px;">
              <a
                href="#"
                style="
                  background:#1E88E5;
                  color:white;
                  padding:14px 24px;
                  text-decoration:none;
                  border-radius:8px;
                  display:inline-block;
                "
              >
                Open Dashboard
              </a>
            </div>
          </div>

          <div style="background:#fafafa; padding:20px; text-align:center; color:#777;">
            © ${new Date().getFullYear()}
            ${appName}
          </div>

        </div>
      </div>
    `;
};

// =====================================================
// ============ REGISTRATION TEMPLATE ==================
// =====================================================

export const registrationTemplate = ({
  name,
  activateLink,
  role,
  appName = "EV Workshop ERP",
}) => {
  return `
      <div style="font-family: Arial, sans-serif; background:#f5f5f5; padding:40px;">

        <div style="max-width:600px; margin:auto; background:white; border-radius:12px; overflow:hidden; box-shadow:0 0 20px rgba(0,0,0,.08);">

          <!-- Header -->

          <div style="background:#1E88E5; padding:30px; text-align:center;">
            <h1 style="color:white; margin:0;">
              ${appName}
            </h1>
          </div>

          <!-- Body -->

          <div style="padding:40px;">

            <h2>
              Welcome ${name},
            </h2>

            <p>
              Your account has been created successfully.
            </p>

            <p>
              Role Assigned:
              <strong>
                ${role}
              </strong>
            </p>

            <p>
              Before using your account, please activate it.
            </p>

            <!-- Activate Button -->

            <div style="margin-top:30px; text-align:center;">

              <a
                href="${activateLink}"
                style="
                  background:#28A745;
                  color:white;
                  padding:14px 30px;
                  text-decoration:none;
                  border-radius:8px;
                  display:inline-block;
                  font-weight:bold;
                "
              >
                Activate Your Account
              </a>

            </div>

            <p style="margin-top:30px; color:#777;">
              If the button does not work, copy and paste this link:
            </p>

            <p>
              <a href="${activateLink}">
                ${activateLink}
              </a>
            </p>

          </div>

          <!-- Footer -->

          <div style="background:#fafafa; padding:20px; text-align:center; color:#777;">
            © ${new Date().getFullYear()}
            ${appName}
          </div>

        </div>

      </div>
    `;
};
