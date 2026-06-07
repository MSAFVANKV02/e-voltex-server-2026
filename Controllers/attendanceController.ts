import { asyncHandler, successResponse } from "../utils/asyncHandler.js";
import User, { UserRole } from "../Models/userSchema.js";
import bcrypt from "bcryptjs";
import { loginSuccessTemplate } from "../templates/emailTemplates.js";
import { sendMail } from "../utils/sendMail.js";
import { controllerHandleError } from "../errors/controllerErrorHandler.js";
import { generateToken, getJwtExpiry } from "../utils/generateToken.js";
import Attendance from "../Models/attendanceSchema.js";
import Settings from "../Models/settingsSchema.js";
import { parseClockTimeToMinutes } from "./settingsController.js";
import { calculateDistanceInMeters } from "../helpers/locationHelper.js";
import Branch from "../Models/branchSchema.js";


const formatDurationText = (totalSeconds: number) => {
  const seconds = Math.max(0, Math.floor(totalSeconds));

  const hours = Math.floor(seconds / 3600);

  const minutes = Math.floor((seconds % 3600) / 60);

  const remainingSeconds = seconds % 60;

  const parts = [];

  if (hours) {
    parts.push(`${hours}H`);
  }

  if (minutes) {
    parts.push(`${minutes}M`);
  }

  if (remainingSeconds || parts.length === 0) {
    parts.push(`${remainingSeconds}S`);
  }

  return parts.join(" ");
};

const syncAttendanceWorkingTime = (attendance: any) => {
  let idleSeconds = 0;
  let workedSeconds = 0;

  attendance.sessions.forEach((session: any, index: number) => {
    if (session.checkOut) {
      workedSeconds += Math.floor(
        (new Date(session.checkOut).getTime() -
          new Date(session.checkIn).getTime()) /
          1000,
      );
    }

    const previousSession = attendance.sessions[index - 1];

    if (previousSession?.checkOut) {
      idleSeconds += Math.floor(
        (new Date(session.checkIn).getTime() -
          new Date(previousSession.checkOut).getTime()) /
          1000,
      );
    }
  });

  idleSeconds = Math.max(0, idleSeconds);

  workedSeconds = Math.max(0, workedSeconds);

  attendance.totalIdleMinutes = Math.floor(idleSeconds / 60);

  attendance.totalWorkedMinutes = Math.floor(workedSeconds / 60);

  attendance.totalWorkingTime = {
    idleTime: idleSeconds,
    idleTimeText: formatDurationText(idleSeconds),
    totalWorked: workedSeconds,
    totalWorkedText: formatDurationText(workedSeconds),
  };
};

const getCurrentTimeMinutes = () => {
  const now = new Date();

  return now.getHours() * 60 + now.getMinutes();
};

const getUserAttendanceSettings = (
  settings: any,
  userId: any,
) => {
  const globalSettings =
    settings?.attendanceSettings || {};

  const userSchedule =
    settings?.userAttendanceSettings?.find(
      (schedule: any) =>
        String(schedule.userId) ===
        String(userId),
    );

  if (!userSchedule) {
    return globalSettings;
  }

  return {
    enableAttendance:
      userSchedule
        ?.attendanceSettings
        ?.enableAttendance ??
      globalSettings.enableAttendance,

    jwtExpiry: {
      type:
        userSchedule
          ?.attendanceSettings
          ?.jwtExpiry?.type ??
        globalSettings
          ?.jwtExpiry?.type,

      hours:
        userSchedule
          ?.attendanceSettings
          ?.jwtExpiry?.hours ??
        globalSettings
          ?.jwtExpiry?.hours,

      startTime:
        userSchedule
          ?.attendanceSettings
          ?.jwtExpiry
          ?.startTime ??
        globalSettings
          ?.jwtExpiry
          ?.startTime,

      endTime:
        userSchedule
          ?.attendanceSettings
          ?.jwtExpiry
          ?.endTime ??
        globalSettings
          ?.jwtExpiry
          ?.endTime,
    },
  };
};

const isInsideTimeWindow = (
  currentMinutes: number,
  startMinutes: number,
  endMinutes: number,
) => {
  if (startMinutes < endMinutes) {
    return currentMinutes >= startMinutes && currentMinutes < endMinutes;
  }

  return currentMinutes >= startMinutes || currentMinutes < endMinutes;
};

const getAttendanceDateBySchedule = (attendanceSettings: any) => {
  const attendanceDate = new Date();

  const jwtExpiry = attendanceSettings?.jwtExpiry;

  if (jwtExpiry?.type === "time") {
    const startMinutes = parseClockTimeToMinutes(
      jwtExpiry.startTime || "09:00",
    );

    const endMinutes = parseClockTimeToMinutes(jwtExpiry.endTime || "18:00");

    const currentMinutes = getCurrentTimeMinutes();

    if (
      startMinutes !== null &&
      endMinutes !== null &&
      startMinutes > endMinutes &&
      currentMinutes < endMinutes
    ) {
      attendanceDate.setDate(attendanceDate.getDate() - 1);
    }
  }

  attendanceDate.setHours(0, 0, 0, 0);

  return attendanceDate;
};

// =====================================================
// ============= LOGIN USER WITH ATTENDANCE ============
// =====================================================

// export const loginAccountWithAttendanceWithoutLocation = asyncHandler(
//   async (req: any, res: any) => {
//     try {
//       // =====================================================
//       // ================= REQUEST BODY ======================
//       // =====================================================

//       const { phone, password } = req.body ?? {};

//       // =====================================================
//       // ================= VALIDATION ========================
//       // =====================================================

//       if (!phone?.trim() || !password?.trim()) {
//         return res.status(400).json({
//           success: false,
//           message: "Phone and password are required",
//         });
//       }

//       // =====================================================
//       // ================= FIND USER =========================
//       // =====================================================

//       const user = await User.findOne({
//         phone,
//       }).select("+password");

//       if (!user) {
//         return res.status(404).json({
//           success: false,
//           message: "User not found",
//         });
//       }

//       // =====================================================
//       // =============== USER ACTIVE CHECK ===================
//       // =====================================================

//       if (!user.isActive) {
//         return res.status(403).json({
//           success: false,
//           message: "User account is inactive",
//         });
//       }

//       // =====================================================
//       // ============== PASSWORD VALIDATION ==================
//       // =====================================================

//       const isPasswordValid = await bcrypt.compare(password, user.password);

//       if (!isPasswordValid) {
//         return res.status(400).json({
//           success: false,
//           message: "Invalid credentials",
//         });
//       }

//       // =====================================================
//       // ============== ATTENDANCE MARKING  ==================
//       // =====================================================

//       const settings = await Settings.findOne();

//       console.log(user._id.toString(), "LOGIN USER ID");

//       console.log(settings?.userAttendanceSettings, "USER SETTINGS");

//       const attendanceSettings = getUserAttendanceSettings(settings, user._id);
//       console.log(attendanceSettings, "FINAL ATTENDANCE SETTINGS");

// // 6a253e6c186b8f1b3a4c84c3
//       if (attendanceSettings && !attendanceSettings.enableAttendance) {
//         return res.status(403).json({
//           success: false,
//           message: "Attendance is disabled",
//         });
//       }


//       const jwtExpiry = attendanceSettings?.jwtExpiry;

//       if (jwtExpiry?.type === "time") {
//         const startTime = jwtExpiry.startTime || "09:00";

//         const endTime = jwtExpiry.endTime || "18:00";

//         const startMinutes = parseClockTimeToMinutes(startTime);

//         const endMinutes = parseClockTimeToMinutes(endTime);

//         if (startMinutes === null || endMinutes === null) {
//           return res.status(400).json({
//             success: false,
//             message:
//               "Attendance time settings are invalid. Use 24-hour format like 09:00 or 18:30, or 12-hour format like 9:00 AM or 6:30 PM",
//           });
//         }

//         const currentMinutes = getCurrentTimeMinutes();

//         if (!isInsideTimeWindow(currentMinutes, startMinutes, endMinutes)) {
//           return res.status(403).json({
//             success: false,
//             message: `Attendance login is allowed only between ${startTime} and ${endTime}`,
//           });
//         }
//       }

//       const today = getAttendanceDateBySchedule(attendanceSettings);

//       let attendance = await Attendance.findOne({
//         userId: user._id,
//         attendanceDate: today,
//       });

//       // First login of day
//       if (!attendance) {
//         attendance = await Attendance.create({
//           userId: user._id,
//           branchId: user.branchId,
//           attendanceDate: today,
//           sessions: [
//             {
//               checkIn: new Date(),
//             },
//           ],
//         });
//       } else {
//         const sessions = attendance.sessions;

//         const now = new Date();

//         const lastSession = sessions[sessions.length - 1];

//         if (lastSession && !lastSession.checkOut) {
//           lastSession.checkOut = now;
//         }

//         sessions.push({
//           checkIn: now,
//         });

//         attendance.status = "present";

//         syncAttendanceWorkingTime(attendance);

//         await attendance.save();
//       }

//       // =====================================================
//       // ================= UPDATE LAST LOGIN =================
//       // =====================================================

//       user.lastLogin = new Date();

//       await user.save();

//       // =====================================================
//       // ================= SEND LOGIN EMAIL ==================
//       // =====================================================

//       if (user.email) {
//         sendMail({
//           emailTo: user.email,

//           subject: "Login Successful",

//           template: loginSuccessTemplate,

//           data: {
//             name: user.name,

//             loginTime: new Date().toLocaleString(),
//           },
//         });
//       }

//       // =====================================================
//       // ================= CREATE JWT TOKEN ==================
//       // =====================================================

//       const { cookieMaxAge } = await getJwtExpiry(user._id);

//       const token = await generateToken({
//         id: user._id,
//         role: user.role,
//         branchId: user.branchId,
//       });

//       // =====================================================
//       // ================= SET COOKIE ========================
//       // =====================================================

//       res.cookie("accessToken", token, {
//         httpOnly: true,

//         secure: process.env.NODE_ENV === "production",

//         sameSite: "strict",

//         // maxAge: 7 * 24 * 60 * 60 * 1000,
//         maxAge: cookieMaxAge,
//       });

//       // =====================================================
//       // ============ REMOVE PASSWORD FROM RESPONSE ==========
//       // =====================================================

//       const userObject = user.toObject();

//       const { password: _password, ...userResponse } = userObject;

//       // =====================================================
//       // ================= SUCCESS RESPONSE ==================
//       // =====================================================

//       return successResponse(
//         res,
//         {
//           user: userResponse,
//           token,
//         },
//         "User logged in successfully",
//       );
//     } catch (error) {
//       return controllerHandleError(error, res);
//     }
//   },
// );

export const loginAccountWithAttendance = asyncHandler(
  async (req: any, res: any) => {
    try {
      // =====================================================
      // ================= REQUEST BODY ======================
      // =====================================================

      const {
        phone,
        password,
        latitude,
        longitude,
      } = req.body ?? {};

      // =====================================================
      // ================= VALIDATION ========================
      // =====================================================

      if (
        !phone?.trim() ||
        !password?.trim()
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Phone and password are required",
        });
      }

      // =====================================================
      // ================= FIND USER =========================
      // =====================================================

      const user =
        await User.findOne({
          phone,
        }).select("+password");

      if (!user) {
        return res.status(404).json({
          success: false,
          message:
            "User not found",
        });
      }

      // =====================================================
      // =============== USER ACTIVE CHECK ===================
      // =====================================================

      if (!user.isActive) {
        return res.status(403).json({
          success: false,
          message:
            "User account is inactive",
        });
      }

      // =====================================================
      // ============== PASSWORD VALIDATION ==================
      // =====================================================

      const isPasswordValid =
        await bcrypt.compare(
          password,
          user.password
        );

      if (!isPasswordValid) {
        return res.status(400).json({
          success: false,
          message:
            "Invalid credentials",
        });
      }

      // =====================================================
      // ================= SETTINGS ==========================
      // =====================================================

      const settings =
        await Settings.findOne();

      const attendanceSettings =
        getUserAttendanceSettings(
          settings,
          user._id
        );

      // =====================================================
      // ============ ATTENDANCE ENABLE CHECK ===============
      // =====================================================

      if (
        attendanceSettings &&
        !attendanceSettings.enableAttendance
      ) {
        return res.status(403).json({
          success: false,
          message:
            "Attendance is disabled",
        });
      }

      // =====================================================
      // =============== TIME WINDOW CHECK ===================
      // =====================================================

      const jwtExpiry =
        attendanceSettings?.jwtExpiry;

      if (
        jwtExpiry?.type ===
        "time"
      ) {
        const startTime =
          jwtExpiry.startTime ||
          "09:00";

        const endTime =
          jwtExpiry.endTime ||
          "18:00";

        const startMinutes =
          parseClockTimeToMinutes(
            startTime
          );

        const endMinutes =
          parseClockTimeToMinutes(
            endTime
          );

        if (
          startMinutes ===
            null ||
          endMinutes === null
        ) {
          return res.status(400).json({
            success: false,
            message:
              "Attendance time settings are invalid",
          });
        }

        const currentMinutes =
          getCurrentTimeMinutes();

        if (
          !isInsideTimeWindow(
            currentMinutes,
            startMinutes,
            endMinutes
          )
        ) {
          return res.status(403).json({
            success: false,
            message: `Attendance login allowed only between ${startTime} and ${endTime}`,
          });
        }
      }

      // =====================================================
      // =============== LOCATION CHECK ======================
      // =====================================================

      let attendanceMarked =
        false;

      let attendanceReason =
        "";

      if (user.branchId) {
        const branch =
          await Branch.findById(
            user.branchId
          );

        if (
          branch?.locationEnabled
        ) {
          if (
            latitude ===
              undefined ||
            longitude ===
              undefined
          ) {
            return res.status(400).json({
              success: false,
              message:
                "Location required for attendance",
            });
          }

          const distance =
            calculateDistanceInMeters(
              Number(
                latitude
              ),
              Number(
                longitude
              ),
              branch.location
                .latitude,
              branch.location
                .longitude
            );

          const isInsideRadius =
            distance <=
            branch.attendanceRadius;

          // =====================================================
          // ============ ATTENDANCE MARKING =====================
          // =====================================================

          if (
            isInsideRadius
          ) {
            const today =
              getAttendanceDateBySchedule(
                attendanceSettings
              );

            let attendance =
              await Attendance.findOne(
                {
                  userId:
                    user._id,
                  attendanceDate:
                    today,
                }
              );

            if (
              !attendance
            ) {
              attendance =
                await Attendance.create(
                  {
                    userId:
                      user._id,

                    branchId:
                      user.branchId,

                    attendanceDate:
                      today,

                    sessions:
                      [
                        {
                          checkIn:
                            new Date(),
                        },
                      ],
                  }
                );
            }

            attendanceMarked =
              true;

            attendanceReason =
              "Attendance marked successfully";
          } else {
            attendanceReason =
              `Outside branch radius (${Math.round(
                distance
              )}m away)`;
          }
        } else {
          // =====================================================
          // ===== LOCATION DISABLED => MARK ATTENDANCE ==========
          // =====================================================

          const today =
            getAttendanceDateBySchedule(
              attendanceSettings
            );

          let attendance =
            await Attendance.findOne(
              {
                userId:
                  user._id,
                attendanceDate:
                  today,
              }
            );

          if (
            !attendance
          ) {
            attendance =
              await Attendance.create(
                {
                  userId:
                    user._id,

                  branchId:
                    user.branchId,

                  attendanceDate:
                    today,

                  sessions:
                    [
                      {
                        checkIn:
                          new Date(),
                      },
                    ],
                }
              );
          }

          attendanceMarked =
            true;

          attendanceReason =
            "Attendance marked";
        }
      }

      // =====================================================
      // ================= UPDATE LAST LOGIN =================
      // =====================================================

      user.lastLogin =
        new Date();

      await user.save();

      // =====================================================
      // ================= SEND LOGIN EMAIL ==================
      // =====================================================

      if (user.email) {
        sendMail({
          emailTo:
            user.email,

          subject:
            "Login Successful",

          template:
            loginSuccessTemplate,

          data: {
            name:
              user.name,

            loginTime:
              new Date().toLocaleString(),
          },
        });
      }

      // =====================================================
      // ================= CREATE JWT TOKEN ==================
      // =====================================================

      const {
        cookieMaxAge,
      } =
        await getJwtExpiry(
          user._id
        );

      const token =
        await generateToken(
          {
            id: user._id,
            role:
              user.role,
            branchId:
              user.branchId,
          }
        );

      // =====================================================
      // ================= SET COOKIE ========================
      // =====================================================

      res.cookie(
        "accessToken",
        token,
        {
          httpOnly:
            true,

          secure:
            process.env
              .NODE_ENV ===
            "production",

          sameSite:
            "strict",

          maxAge:
            cookieMaxAge,
        }
      );

      // =====================================================
      // ============ REMOVE PASSWORD FROM RESPONSE ==========
      // =====================================================

      const userObject =
        user.toObject();

      const {
        password:
          _password,
        ...userResponse
      } = userObject;

      // =====================================================
      // ================= SUCCESS RESPONSE ==================
      // =====================================================

      return successResponse(
        res,
        {
          user:
            userResponse,

          token,

          attendanceMarked,

          attendanceReason,
        },
        "User logged in successfully"
      );
    } catch (error) {
      return controllerHandleError(
        error,
        res
      );
    }
  }
);

// =====================================================
// ============= LOGOUT USER WITH ATTENDANCE ============
// =====================================================
export const logoutWithAttendance = asyncHandler(async (req: any, res: any) => {
  const userId = req.user.id;

  const settings = await Settings.findOne();

  const attendanceSettings = getUserAttendanceSettings(settings, userId);

  const today = getAttendanceDateBySchedule(attendanceSettings);

  const attendance = await Attendance.findOne({
    userId,
    attendanceDate: today,
  });

  if (attendance) {
    const sessions = attendance.sessions;

    const lastSession = sessions[sessions.length - 1];

    if (lastSession && !lastSession.checkOut) {
      lastSession.checkOut = new Date();

      attendance.status = "checked_out";

      syncAttendanceWorkingTime(attendance);

      await attendance.save();
    }
  }

  res.clearCookie("accessToken");

  return successResponse(res, null, "Logout successful");
});
