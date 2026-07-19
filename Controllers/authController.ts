import bcrypt from "bcryptjs"
import crypto from "crypto"
import { UserRole, Users } from "../Models/userSchema.js"

import { asyncHandler, successResponse } from "../utils/asyncHandler.js"

import { controllerHandleError } from "../errors/controllerErrorHandler.js"
import { sendMail } from "../utils/sendMail.js"
import {
  forgotPasswordOtpTemplate,
  loginSuccessTemplate,
  registrationTemplate,
} from "../templates/emailTemplates.js"
import { generateToken } from "../utils/generateToken.js"
import { generateEmployeeId } from "../helpers/generateEmployeeId.js"
import { getUploadedFilePath } from "../helpers/filePathHelper.js"
import { generateOtp } from "../helpers/generateOtp.js"
import mongoose from "mongoose"
import { Branch } from "../Models/branchSchema.js"

const isMobileFileJsonString = (value: unknown) => {
  if (typeof value !== "string") return false

  try {
    const parsedValue = JSON.parse(value)

    return Boolean(parsedValue?.uri)
  } catch {
    return false
  }
}

// =====================================================
// ================= REGISTER USER =====================
// =====================================================

export const registerAccountUser = asyncHandler(async (req: any, res: any) => {
  // =====================================================
  // ================= REQUEST BODY =======================
  // =====================================================
  // console.log(req.body, "register func");

  const {
    name,
    email,
    phone,
    password,
    role,
    subRole,
    branchId,
    profileImage,
    location,
    createdBy,
  } = req.body ?? {}

  // const uploadedProfileImage = req.file
  //   ? `/${req.file.path
  //       .replace(process.cwd(), "")
  //       .replace(/\\/g, "/")
  //       .replace(/^\/+/, "")}`
  //   : null;
  const uploadedProfileImage = getUploadedFilePath(req, req.file, true)
  const mobileProfileImage =
    typeof req.mobileFile?.uri === "string" && !req.mobileFile.isDeviceLocalUri
      ? req.mobileFile.uri
      : typeof profileImage === "string" &&
          !isMobileFileJsonString(profileImage)
        ? profileImage
        : null

  const hasBodyFields = req.body && Object.keys(req.body).length > 0

  if (req.mobileFile?.isDeviceLocalUri) {
    return res.status(400).json({
      success: false,
      message:
        "profileImage must be uploaded as multipart form-data. A file:// URI exists only on the mobile device and cannot be stored by the backend.",
    })
  }

  if (!hasBodyFields && !req.file) {
    return res.status(400).json({
      success: false,
      message: "Request body must be sent as JSON or form data",
    })
  }

  let parsedLocation = null

  if (location) {
    try {
      parsedLocation =
        typeof location === "string" ? JSON.parse(location) : location
    } catch {
      parsedLocation = null
    }
  }

  // =====================================================
  // ================= BASIC VALIDATION ==================
  // =====================================================

  const requiredFields = {
    name,
    phone,
    password,
    role,
    subRole,
  }

  const missingFields = Object.entries(requiredFields)
    .filter(([_, value]) => !value?.toString().trim())
    .map(([key]) => key)

  if (missingFields.length > 0) {
    return res.status(400).json({
      success: false,
      message: `${missingFields.join(", ")} required`,
    })
  }

  // if (!name?.trim() || !phone?.trim() || !password?.trim() || !role) {
  //   return res.status(400).json({
  //     success: false,
  //     message: "Name, phone, password and role are required",
  //   });
  // }

  // =====================================================
  // ================= EMAIL VALIDATION ==================
  // =====================================================

  if (email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

    if (!emailRegex.test(email)) {
      throw new Error("Please enter a valid email address")
    }
  }

  // =====================================================
  // ================= PHONE VALIDATION ==================
  // =====================================================

  if (!/^\d{10}$/.test(phone)) {
    throw new Error("Phone number must be 10 digits")
  }

  // =====================================================
  // =============== PASSWORD VALIDATION =================
  // =====================================================

  if (password.length < 6) {
    throw new Error("Password must be at least 6 characters")
  }

  // =====================================================
  // ================= ROLE VALIDATION ===================
  // =====================================================

  const allowedRoles = Object.values(UserRole)

  if (!allowedRoles.includes(role as UserRole)) {
    throw new Error("Invalid role selected")
  }

  // =====================================================
  // =============== BRANCH VALIDATION ===================
  // =====================================================

  const branchRequiredRoles = [
    UserRole.ADMIN,
    UserRole.STAFF,
    // UserRole.SUPER_ADMIN,
  ]

  if (branchRequiredRoles.includes(role as UserRole) && !branchId) {
    throw new Error("Branch is required for selected role")
  }

  // =====================================================
  // ============== OBJECT ID VALIDATION =================
  // =====================================================

  if (branchId && !mongoose.Types.ObjectId.isValid(branchId)) {
    throw new Error("Invalid branch id")
  }

  // =====================================================
  // ============== BRANCH EXISTS VALIDATION =============
  // =====================================================

  if (branchId) {
    const branch = await Branch.findById(branchId)

    if (!branch) {
      throw new Error("Branch not found")
    }
  }

  // =====================================================
  // =============== CHECK USER EXISTS ===================
  // =====================================================

  const existingUser = await Users.findOne({
    $or: [
      {
        phone,
      },

      ...(email
        ? [
            {
              email,
            },
          ]
        : []),
    ],
  })

  if (existingUser) {
    if (existingUser.phone === phone) {
      throw new Error("Phone number already exists")
    }

    if (email && existingUser.email === email) {
      throw new Error("Email already exists")
    }
  }

  // =====================================================
  // ============== ADMIN EXISTENCE CHECK ================
  // =====================================================

  if (role === UserRole.ADMIN) {
    const existingAdmin = await Users.findOne({
      role: UserRole.ADMIN,
    })

    if (existingAdmin) {
      throw new Error("Admin already exists")
    }
  }

  // =====================================================
  // ================ HASH PASSWORD ======================
  // =====================================================

  const hashedPassword = await bcrypt.hash(password, 10)

  // =====================================================
  // ============ GENERATE EMPLOYEE ID ===================
  // =====================================================

  // const employeeId = `EMP-${Date.now()}`;
  const employeeId = await generateEmployeeId()

  // ===================
  // let isActive;

  // if (createdBy.trim() !== "admin") {
  //   isActive = true;
  // }

  // =====================================================
  // ============ GENERATE ACTIVATION TOKEN ==============
  // =====================================================

  const activationToken = crypto.randomBytes(32).toString("hex")

  // =====================================================
  // ================= CREATE USER =======================
  // =====================================================

  const newUser = await Users.create({
    name: name.trim(),

    email: email?.trim() || null,

    phone: phone.trim(),

    password: hashedPassword,

    role,

    subRole,

    branchId: branchId || null,

    profileImage: uploadedProfileImage || mobileProfileImage || null,

    employeeId,
    activationToken,

    location: parsedLocation
      ? {
          address: parsedLocation.address || "",
          lat: parsedLocation.lat || null,
          lng: parsedLocation.lng || null,
        }
      : null,

    // isActive,
  })

  // =====================================================
  // ============= SEND REGISTRATION EMAIL ===============
  // =====================================================

  if (newUser.email) {
    // =====================================================
    // ============= GENERATE ACTIVATE URL ================
    // =====================================================

    const backendUrl = `${req.protocol}://${req.get("host")}`

    // const activateLink = `${backendUrl}/api/auth/activate-account/${newUser._id}`;
    // const activateLink = `${backendUrl}/activate-account/${activationToken}`;
    const activateLink = `${backendUrl}/activate-account/${activationToken}`

    sendMail({
      emailTo: newUser.email,

      subject: "Activate Your Account",

      template: registrationTemplate,

      data: {
        name: newUser.name,

        role: newUser.role,

        activateLink,
      },
    })
  }

  // =====================================================
  // ============ REMOVE PASSWORD FROM RESPONSE ==========
  // =====================================================

  const userObject = newUser.toObject()

  const { password: _password, ...userResponse } = userObject

  // =====================================================
  // ================= SUCCESS RESPONSE ==================
  // =====================================================

  return successResponse(res, userResponse, "User registered successfully")
})

// =====================================================
// ==================== LOGIN USER =====================
// =====================================================

export const loginAccountUser = asyncHandler(async (req: any, res: any) => {
  try {
    // =====================================================
    // ================= REQUEST BODY ======================
    // =====================================================

    const { phone, password } = req.body ?? {}
    console.log(phone, password, "phone, password ")

    // =====================================================
    // ================= VALIDATION ========================
    // =====================================================

    if (!phone?.trim() || !password?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Phone and password are required",
      })
    }

    // =====================================================
    // ================= FIND USER =========================
    // =====================================================

    const user = await Users.findOne({
      phone,
    }).select("+password")

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      })
    }

    // =====================================================
    // =============== USER ACTIVE CHECK ===================
    // =====================================================

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: "User account is inactive",
      })
    }

    // =====================================================
    // ============== PASSWORD VALIDATION ==================
    // =====================================================

    const isPasswordValid = await bcrypt.compare(password, user.password)

    if (!isPasswordValid) {
      return res.status(400).json({
        success: false,
        message: "Invalid credentials",
      })
    }

    // =====================================================
    // ================= UPDATE LAST LOGIN =================
    // =====================================================

    user.lastLogin = new Date()

    await user.save()

    // =====================================================
    // ================= SEND LOGIN EMAIL ==================
    // =====================================================

    if (user.email) {
      sendMail({
        emailTo: user.email,

        subject: "Login Successful",

        template: loginSuccessTemplate,

        data: {
          name: user.name,

          loginTime: new Date().toLocaleString(),
        },
      })
    }

    // =====================================================
    // ================= CREATE JWT TOKEN ==================
    // =====================================================

    const token = await generateToken({
      id: user._id,
      role: user.role,
      branchId: user.branchId,
    })

    // =====================================================
    // ================= SET COOKIE ========================
    // =====================================================

    res.cookie("auth_token", token, {
      httpOnly: true,

      secure: process.env.NODE_ENV === "production",

      sameSite: "strict",

      maxAge: 7 * 24 * 60 * 60 * 1000,
    })

    // =====================================================
    // ============ REMOVE PASSWORD FROM RESPONSE ==========
    // =====================================================

    const userObject = user.toObject()

    const { password: _password, ...userResponse } = userObject

    // =====================================================
    // ================= SUCCESS RESPONSE ==================
    // =====================================================

    return successResponse(
      res,
      {
        user: userResponse,
        token,
      },
      "User logged in successfully",
    )
  } catch (error) {
    return controllerHandleError(error, res)
  }
})

// / =====================================================
// ==================== LOGIN USER =====================
// =====================================================

export const superAdminLoginAccountUser = asyncHandler(
  async (req: any, res: any) => {
    try {
      // =====================================================
      // ================= REQUEST BODY ======================
      // =====================================================

      const { email, password } = req.body ?? {}

      // =====================================================
      // ================= VALIDATION ========================
      // =====================================================

      if (!email?.trim() || !password?.trim()) {
        return res.status(400).json({
          success: false,
          message: "email and password are required",
        })
      }

      // =====================================================
      // ================= FIND USER =========================
      // =====================================================

      const user = await Users.findOne({
        email,
      }).select("+password")

      if (!user) {
        return res.status(404).json({
          success: false,
          message: "User not found",
        })
      }

      // =====================================================
      // =============== USER ACTIVE CHECK ===================
      // =====================================================

      if (!user.isActive) {
        return res.status(403).json({
          success: false,
          message: "User account is inactive",
        })
      }

      // =====================================================
      // ============== PASSWORD VALIDATION ==================
      // =====================================================

      const isPasswordValid = await bcrypt.compare(password, user.password)

      if (!isPasswordValid) {
        return res.status(400).json({
          success: false,
          message: "Invalid credentials",
        })
      }

      // =====================================================
      // ================= UPDATE LAST LOGIN =================
      // =====================================================

      user.lastLogin = new Date()

      await user.save()

      // =====================================================
      // ================= SEND LOGIN EMAIL ==================
      // =====================================================

      // if (user.email) {
      //   sendMail({
      //     emailTo: user.email,

      //     subject: "Login Successful",

      //     template: loginSuccessTemplate,

      //     data: {
      //       name: user.name,

      //       loginTime: new Date().toLocaleString(),
      //     },
      //   })
      // }

      // =====================================================
      // ================= CREATE JWT TOKEN ==================
      // =====================================================

      const token = await generateToken({
        id: user._id,
        role: user.role,
        branchId: user.branchId,
      })

      // =====================================================
      // ================= SET COOKIE ========================
      // =====================================================

      res.cookie("auth_token", token, {
        httpOnly: true,

        secure: process.env.NODE_ENV === "production",

        sameSite: "strict",

        maxAge: 7 * 24 * 60 * 60 * 1000,
      })

      // =====================================================
      // ============ REMOVE PASSWORD FROM RESPONSE ==========
      // =====================================================

      await user.populate("branchId")

      const userObject: any = user.toObject()
      userObject.branch = userObject.branchId
      userObject.branchId = user.branchId?._id || user.branchId

      // const { password: _password, __v, _id, ...userResponse } = userObject
      const { ...userResponse } = userObject

      // console.log(userResponse, "userResponse")

      // =====================================================
      // ================= SUCCESS RESPONSE ==================
      // =====================================================

      return successResponse(
        res,
        {
          user: userResponse,
          token,
        },
        "User logged in successfully",
      )
    } catch (error) {
      return controllerHandleError(error, res)
    }
  },
)

// =====================================================
// =============== ACTIVATE ACCOUNT ====================
// =====================================================

// export const activateAccount = asyncHandler(async (req: any, res: any) => {
//   // =====================================================
//   // ================= PARAMS ============================
//   // =====================================================

//   const { userId } = req.params;

//   // =====================================================
//   // ================= FIND USER =========================
//   // =====================================================

//   const user = await Users.findById(userId);

//   if (!user) {
//     return res.render("activation-error", {
//       message: "User not found",
//     });
//   }

//   // =====================================================
//   // ============ ALREADY ACTIVATED ======================
//   // =====================================================

//   if (user.isActive) {
//     return res.render("activation-error", {
//       message: "Account already activated",
//     });
//   }

//   // =====================================================
//   // ================ ACTIVATE USER ======================
//   // =====================================================

//   user.isActive = true;

//   await user.save();

//   // =====================================================
//   // ================= SUCCESS PAGE ======================
//   // =====================================================

//   return res.render("activation-success", {
//     name: user.name,

//     loginUrl: process.env.FRONTEND_URL,
//   });
// });

// =====================================================
// =============== ACTIVATE ACCOUNT ====================
// =====================================================

export const activateAccount = asyncHandler(async (req: any, res: any) => {
  // =====================================================
  // ================= PARAMS ============================
  // =====================================================

  const { token } = req.params

  // =====================================================
  // ================= FIND USER =========================
  // =====================================================

  const user = await Users.findOne({
    activationToken: token,
  })

  // =====================================================
  // ================= USER NOT FOUND ===================
  // =====================================================

  if (!user) {
    return res.status(404).json({
      success: false,
      message: "Invalid activation link",
    })
  }

  // =====================================================
  // ============ ALREADY ACTIVATED =====================
  // =====================================================

  if (user.isActive) {
    return res.status(200).json({
      success: true,
      alreadyActive: true,
      message: "Account already activated",
    })
  }

  // =====================================================
  // ================ ACTIVATE USER =====================
  // =====================================================

  user.isActive = true
  user.status = "ACTIVATED"

  await user.save()

  // =====================================================
  // ================= SUCCESS RESPONSE =================
  // =====================================================

  return res.status(200).json({
    success: true,

    message: "Account activated successfully",

    user: {
      name: user.name,
    },
  })
})

export const getActivationStatus = asyncHandler(async (req: any, res: any) => {
  // =====================================================
  // ================= PARAMS ============================
  // =====================================================

  const { token } = req.params

  // =====================================================
  // ================= FIND USER =========================
  // =====================================================

  const user = await Users.findOne({
    activationToken: token,
  })

  // =====================================================
  // ================= USER NOT FOUND ====================
  // =====================================================

  if (!user) {
    return res.status(404).json({
      success: false,
      message: "Invalid activation link",
    })
  }

  user.status = "PENDING"

  await user.save()

  // =====================================================
  // ================= RETURN STATUS =====================
  // =====================================================

  return res.status(200).json({
    success: true,

    data: {
      isActive: user.isActive,
      name: user.name,
    },
  })
})

// =====================================================
// ============== FORGOT PASSWORD ======================
// =====================================================

export const forgotPassword = asyncHandler(async (req: any, res: any) => {
  const { email } = req.body ?? {}

  if (!email?.trim()) {
    throw new Error("Email required")
  }

  const user = await Users.findOne({
    email: email.trim().toLowerCase(),
  })

  if (!user) {
    throw new Error("User not found")
  }

  // =====================================================
  // ================= GENERATE OTP ======================
  // =====================================================

  const otp = generateOtp()

  // =====================================================
  // ================= SAVE OTP ==========================
  // =====================================================

  user.forgotPasswordOtp = otp

  user.forgotPasswordOtpExpiry = new Date(Date.now() + 10 * 60 * 1000)

  await user.save()

  // =====================================================
  // ================= SEND EMAIL ========================
  // =====================================================

  sendMail({
    emailTo: user.email,

    subject: "Reset Password OTP",

    template: forgotPasswordOtpTemplate,

    data: {
      name: user.name,
      otp,
    },
  })

  return successResponse(res, null, "OTP sent to email")
})

// =====================================================
// ===== VERIFY OTP AND RESET PASSWORD =================
// =====================================================

export const verifyForgotPasswordOtp = asyncHandler(
  async (req: any, res: any) => {
    const { email, otp, password } = req.body ?? {}

    // =====================================================
    // ================= VALIDATION ========================
    // =====================================================

    const requiredFields = {
      email,
      otp,
      password,
    }

    const missingFields = Object.entries(requiredFields)
      .filter(([_, value]) => !value?.toString().trim())
      .map(([key]) => key)

    if (missingFields.length > 0) {
      throw new Error(`${missingFields.join(", ")} required`)
    }

    if (password.length < 6) {
      throw new Error("Password must be at least 6 characters")
    }

    // =====================================================
    // ================= FIND USER =========================
    // =====================================================

    const user = await Users.findOne({
      email: email.trim().toLowerCase(),
    }).select("+password")

    if (!user) {
      throw new Error("User not found")
    }

    // =====================================================
    // ================= OTP CHECK =========================
    // =====================================================

    if (user.forgotPasswordOtp !== otp) {
      throw new Error("Invalid OTP")
    }

    // =====================================================
    // ================= OTP EXPIRY ========================
    // =====================================================

    if (
      !user.forgotPasswordOtpExpiry ||
      new Date() > user.forgotPasswordOtpExpiry
    ) {
      throw new Error("OTP expired")
    }

    // =====================================================
    // ================= HASH PASSWORD =====================
    // =====================================================

    const hashedPassword = await bcrypt.hash(password, 10)

    // =====================================================
    // ================= UPDATE USER =======================
    // =====================================================

    user.password = hashedPassword

    user.forgotPasswordOtp = undefined

    user.forgotPasswordOtpExpiry = undefined

    await user.save()

    return successResponse(res, null, "Password updated successfully")
  },
)

// =====================================================
// ==================== LOGOUT USER ====================
// =====================================================

export const logoutUser = asyncHandler(async (req: any, res: any) => {
  try {
    // ==========================================
    // ============ CLEAR COOKIE ================
    // ==========================================
    console.log("logout")

    res.cookie("auth_token", "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      expires: new Date(0),
    })

    res.clearCookie("connect.sid", {
      path: "/",
      domain: process.env.COOKIE_DOMAIN,
      secure: process.env.NODE_ENV === "production",
      // httpOnly: true,
      sameSite: "strict",
    })

    // ==========================================
    // ========= SUCCESS RESPONSE ===============
    // ==========================================

    return successResponse(res, null, "User logged out successfully")
  } catch (error) {
    return controllerHandleError(error, res)
  }
})
