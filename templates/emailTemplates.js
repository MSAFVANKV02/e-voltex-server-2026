// =====================================================
// ================= BASE EMAIL LAYOUT =================
// =====================================================

const emailLayout = ({
  appName = "E-VOLTEX",
  content,
}) => {
  return `
  <div style="
    margin:0;
    padding:30px 15px;
    background:#f3f3f3;
    font-family:Arial, sans-serif;
  ">

    <div style="
      max-width:600px;
      margin:auto;
      background:#ffffff;
      border-radius:14px;
      overflow:hidden;
      border:1px solid #eaeaea;
    ">

      <!-- Header -->

      <div style="
        background:#67E0B0;
        padding:28px 20px;
        text-align:center;
      ">
        <h1 style="
          margin:0;
          font-size:32px;
          font-weight:800;
          color:#000;
          letter-spacing:1px;
        ">
          ${appName}
        </h1>
      </div>

      <!-- Body -->

      <div style="
        padding:50px 40px;
        text-align:center;
      ">
        ${content}
      </div>

      <!-- Footer -->

      <div style="
        background:#E5E5E5;
        padding:18px;
        text-align:center;
        font-size:13px;
        color:#444;
      ">
        © ${new Date().getFullYear()}
        EV Workshop ERP |
        Powered by Safenettech
      </div>

    </div>
  </div>
  `;
};

// =====================================================
// =============== LOGIN SUCCESS TEMPLATE ==============
// =====================================================

export const loginSuccessTemplate = ({
  name,
  loginTime,
  dashboardLink = "#",
}) => {
  return emailLayout({
    content: `
      <h2 style="
        margin:0;
        font-size:28px;
        font-weight:700;
        color:#111;
      ">
        Welcome ${name},
      </h2>

      <p style="
        font-size:16px;
        margin:12px 0;
        color:#333;
      ">
        Your account was logged in successfully.
      </p>

      <div style="
        background:#f8f8f8;
        border-radius:8px;
        padding:14px;
        margin:24px auto;
        max-width:320px;
      ">
        <p style="
          margin:0;
          font-size:14px;
          color:#444;
        ">
          <strong>Login Time:</strong> ${loginTime}
        </p>
      </div>

      <a
        href="${dashboardLink}"
        style="
          display:inline-block;
          background:#67E0B0;
          color:#000;
          text-decoration:none;
          padding:14px 28px;
          border-radius:10px;
          font-size:15px;
          font-weight:700;
        "
      >
        OPEN DASHBOARD
      </a>
    `,
  });
};

// =====================================================
// ============ REGISTRATION TEMPLATE ==================
// =====================================================

export const registrationTemplate = ({
  name,
  activateLink,
  role,
}) => {
  return emailLayout({
    content: `
      <h2 style="
        margin:0;
        font-size:28px;
        font-weight:700;
        color:#111;
      ">
        Welcome ${name},
      </h2>

      <p style="
        font-size:16px;
        margin:12px 0;
        color:#333;
      ">
        Your account has been created successfully.
      </p>

      <p style="
        font-size:16px;
        margin-top:18px;
        color:#222;
      ">
        <strong>Role Assigned:</strong>
        ${role}
      </p>

      <p style="
        margin-top:40px;
        font-size:16px;
        color:#444;
      ">
        Before using your account, please activate it.
      </p>

      <div style="margin-top:25px;">
        <a
          href="${activateLink}"
          style="
            display:inline-block;
            background:#67E0B0;
            color:#000;
            text-decoration:none;
            padding:15px 32px;
            border-radius:10px;
            font-size:15px;
            font-weight:700;
          "
        >
          ACTIVATE ACCOUNT
        </a>
      </div>
    `,
  });
};


// =====================================================
// =========== FORGOT PASSWORD TEMPLATE ================
// =====================================================

export const forgotPasswordOtpTemplate = ({
  name,
  otp,
  appName = "E-VOLTEX",
}) => {
  return emailLayout({
    appName,

    content: `
      <h2 style="
        margin:0 0 15px;
        font-size:28px;
        color:#111;
      ">
        Password Reset Request
      </h2>

      <p style="
        margin:0 0 20px;
        color:#555;
        font-size:16px;
        line-height:1.7;
      ">
        Hi <b>${name}</b>, <br />
        We received a request to reset your password.
      </p>

      <div style="
        background:#f5f5f5;
        display:inline-block;
        padding:18px 40px;
        border-radius:10px;
        letter-spacing:8px;
        font-size:34px;
        font-weight:700;
        color:#111;
        margin:20px 0;
      ">
        ${otp}
      </div>

      <p style="
        color:#666;
        font-size:14px;
        margin-top:20px;
      ">
        This OTP will expire in <b>10 minutes</b>.
      </p>

      <p style="
        color:#888;
        font-size:13px;
        margin-top:10px;
      ">
        If you didn’t request this, please ignore this email.
      </p>
    `,
  });
};

// =====================================================
// ============ JOB CARD CASE CREATED ==================
// =====================================================

export const jobCardCaseCreatedTemplate = ({
  recipientName = "Team",
  caseNumber,
  jobCardNumber,
  customerName,
  customerPhone,
  vehicleNumber,
  branchName,
  createdAt,
}) => {
  return emailLayout({
    content: `
      <h2 style="
        margin:0;
        font-size:26px;
        font-weight:700;
        color:#111;
      ">
        New Service Case Created
      </h2>

      <p style="
        font-size:16px;
        margin:12px 0 24px;
        color:#333;
        line-height:1.6;
      ">
        Hi <b>${recipientName}</b>, a new service request has been created and is waiting in the queue.
      </p>

      <div style="
        background:#f8f8f8;
        border-radius:10px;
        padding:18px;
        margin:0 auto 24px;
        max-width:420px;
        text-align:left;
      ">
        <p style="margin:8px 0;color:#333;"><b>Case No:</b> ${caseNumber || "-"}</p>
        <p style="margin:8px 0;color:#333;"><b>Job Card No:</b> ${jobCardNumber || "-"}</p>
        <p style="margin:8px 0;color:#333;"><b>Customer:</b> ${customerName || "-"}</p>
        <p style="margin:8px 0;color:#333;"><b>Mobile:</b> ${customerPhone || "-"}</p>
        <p style="margin:8px 0;color:#333;"><b>Vehicle:</b> ${vehicleNumber || "-"}</p>
        <p style="margin:8px 0;color:#333;"><b>Branch:</b> ${branchName || "-"}</p>
        <p style="margin:8px 0;color:#333;"><b>Created At:</b> ${createdAt || "-"}</p>
      </div>

      <p style="
        margin:0;
        color:#555;
        font-size:14px;
      ">
        Please open the service request queue to review and assign the next action.
      </p>
    `,
  });
};
