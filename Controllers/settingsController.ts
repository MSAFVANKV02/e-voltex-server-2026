import { asyncHandler, successResponse } from "../utils/asyncHandler.js";
import { controllerHandleError } from "../errors/controllerErrorHandler.js";
import mongoose from "mongoose";
import Settings from "../Models/settingsSchema.js";

export const parseClockTimeToMinutes = (
  value: string,
) => {
  if (
    typeof value !== "string" ||
    !value.trim()
  ) {
    return null;
  }

  const time = value.trim();

  const twelveHourMatch =
    time.match(
      /^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)$/i,
    );

  if (twelveHourMatch) {
    let hours = Number(
      twelveHourMatch[1],
    );

    const minutes = Number(
      twelveHourMatch[2] || 0,
    );

    const meridiem =
      twelveHourMatch[3].toUpperCase();

    if (
      hours < 1 ||
      hours > 12 ||
      minutes < 0 ||
      minutes > 59
    ) {
      return null;
    }

    if (meridiem === "PM" && hours !== 12) {
      hours += 12;
    }

    if (meridiem === "AM" && hours === 12) {
      hours = 0;
    }

    return hours * 60 + minutes;
  }

  const twentyFourHourMatch =
    time.match(/^(\d{1,2}):(\d{2})$/);

  if (twentyFourHourMatch) {
    const hours = Number(
      twentyFourHourMatch[1],
    );

    const minutes = Number(
      twentyFourHourMatch[2],
    );

    if (
      hours < 0 ||
      hours > 23 ||
      minutes < 0 ||
      minutes > 59
    ) {
      return null;
    }

    return hours * 60 + minutes;
  }

  return null;
};

const formatMinutesToClockTime = (
  totalMinutes: number,
) => {
  const hours = Math.floor(
    totalMinutes / 60,
  );

  const minutes = totalMinutes % 60;

  return `${String(hours).padStart(
    2,
    "0",
  )}:${String(minutes).padStart(
    2,
    "0",
  )}`;
};

const flattenSettingsBody = (
  data: Record<string, any>,
  prefix = "",
) => {
  return Object.entries(data).reduce(
    (result, [key, value]) => {
      const path = prefix
        ? `${prefix}.${key}`
        : key;

      if (
        value &&
        typeof value === "object" &&
        !Array.isArray(value) &&
        !(value instanceof Date)
      ) {
        return {
          ...result,
          ...flattenSettingsBody(
            value,
            path,
          ),
        };
      }

      return {
        ...result,
        [path]: value,
      };
    },
    {} as Record<string, any>,
  );
};

const validateAndNormalizeAttendanceSettings =
  (
    attendanceSettings: Record<
      string,
      any
    >,
    label = "attendanceSettings",
  ) => {
    const jwtExpiry =
      attendanceSettings.jwtExpiry;

    if (
      attendanceSettings.enableAttendance !==
        undefined &&
      typeof attendanceSettings.enableAttendance !==
        "boolean"
    ) {
      return {
        error:
          `${label}.enableAttendance must be boolean`,
      };
    }

    if (!jwtExpiry) {
      return { error: null };
    }

    if (
      jwtExpiry.type &&
      !["hour", "time"].includes(
        jwtExpiry.type,
      )
    ) {
      return {
        error:
          `${label}.jwtExpiry.type must be hour or time`,
      };
    }

    if (
      jwtExpiry.hours !== undefined
    ) {
      const hours = Number(
        jwtExpiry.hours,
      );

      if (!hours || hours <= 0) {
        return {
          error:
            `${label}.jwtExpiry.hours must be greater than 0`,
        };
      }

      jwtExpiry.hours = hours;
    }

    const timeFields = [
      "startTime",
      "endTime",
    ];

    for (const field of timeFields) {
      if (
        jwtExpiry[field] !== undefined
      ) {
        const minutes =
          parseClockTimeToMinutes(
            jwtExpiry[field],
          );

        if (minutes === null) {
          return {
            error:
              `${label}.jwtExpiry.${field} must be a valid time. Use 24-hour format like 09:00 or 18:30, or 12-hour format like 9:00 AM or 6:30 PM`,
          };
        }

        jwtExpiry[field] =
          formatMinutesToClockTime(
            minutes,
          );
      }
    }

    const startTimeMinutes =
      jwtExpiry.startTime !== undefined
        ? parseClockTimeToMinutes(
            jwtExpiry.startTime,
          )
        : null;

    const endTimeMinutes =
      jwtExpiry.endTime !== undefined
        ? parseClockTimeToMinutes(
            jwtExpiry.endTime,
          )
        : null;

    if (
      startTimeMinutes !== null &&
      endTimeMinutes !== null &&
      startTimeMinutes === endTimeMinutes
    ) {
      return {
        error:
          `${label}.jwtExpiry.startTime and endTime cannot be the same`,
      };
    }

    return { error: null };
  };

// =====================================================
// ================= CREATE SETTINGS ===================
// =====================================================

export const createSettings =
  asyncHandler(async (req: any, res: any) => {
    try {
      if (
        !req.body ||
        Object.keys(req.body).length === 0
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Settings body is required",
        });
      }

      const updateBody =
        flattenSettingsBody(req.body);

      if (req.body.attendanceSettings) {
        const { error } =
          validateAndNormalizeAttendanceSettings(
            req.body.attendanceSettings,
          );

        if (error) {
          return res.status(400).json({
            success: false,
            message: error,
          });
        }

        Object.assign(
          updateBody,
          flattenSettingsBody({
            attendanceSettings:
              req.body
                .attendanceSettings,
          }),
        );
      }

      if (
        req.body.userAttendanceSettings !==
          undefined
      ) {
        if (
          !Array.isArray(
            req.body.userAttendanceSettings,
          )
        ) {
          return res.status(400).json({
            success: false,
            message:
              "userAttendanceSettings must be an array",
          });
        }

        for (const [
          index,
          userSetting,
        ] of req.body.userAttendanceSettings.entries()) {
          if (
            !mongoose.Types.ObjectId.isValid(
              userSetting.userId,
            )
          ) {
            return res.status(400).json({
              success: false,
              message:
                `userAttendanceSettings.${index}.userId must be a valid user id`,
            });
          }

          if (
            !userSetting.attendanceSettings
          ) {
            return res.status(400).json({
              success: false,
              message:
                `userAttendanceSettings.${index}.attendanceSettings is required`,
            });
          }

          const { error } =
            validateAndNormalizeAttendanceSettings(
              userSetting.attendanceSettings,
              `userAttendanceSettings.${index}.attendanceSettings`,
            );

          if (error) {
            return res.status(400).json({
              success: false,
              message: error,
            });
          }
        }

        updateBody.userAttendanceSettings =
          req.body.userAttendanceSettings;
      }

      const jwtExpiryType =
        updateBody[
          "attendanceSettings.jwtExpiry.type"
        ];

      if (
        jwtExpiryType &&
        !["hour", "time"].includes(
          jwtExpiryType,
        )
      ) {
        return res.status(400).json({
          success: false,
          message:
            "jwtExpiry type must be hour or time",
        });
      }

      const jwtExpiryHours =
        updateBody[
          "attendanceSettings.jwtExpiry.hours"
        ];

      if (
        jwtExpiryHours !== undefined
      ) {
        const hours =
          Number(jwtExpiryHours);

        if (!hours || hours <= 0) {
          return res.status(400).json({
            success: false,
            message:
              "jwtExpiry hours must be greater than 0",
          });
        }

        updateBody[
          "attendanceSettings.jwtExpiry.hours"
        ] = hours;
      }

      const timeFields = [
        "attendanceSettings.jwtExpiry.startTime",
        "attendanceSettings.jwtExpiry.endTime",
      ];

      for (const field of timeFields) {
        if (
          updateBody[field] !== undefined
        ) {
          const minutes =
            parseClockTimeToMinutes(
              updateBody[field],
            );

          if (minutes === null) {
            return res.status(400).json({
              success: false,
              message:
                `${field.split(".").pop()} must be a valid time. Use 24-hour format like 09:00 or 18:30, or 12-hour format like 9:00 AM or 6:30 PM`,
            });
          }

          updateBody[field] =
            formatMinutesToClockTime(
              minutes,
            );
        }
      }

      const startTimeMinutes =
        updateBody[
          "attendanceSettings.jwtExpiry.startTime"
        ] !== undefined
          ? parseClockTimeToMinutes(
              updateBody[
                "attendanceSettings.jwtExpiry.startTime"
              ],
            )
          : null;

      const endTimeMinutes =
        updateBody[
          "attendanceSettings.jwtExpiry.endTime"
        ] !== undefined
          ? parseClockTimeToMinutes(
              updateBody[
                "attendanceSettings.jwtExpiry.endTime"
              ],
            )
          : null;

      if (
        startTimeMinutes !== null &&
        endTimeMinutes !== null &&
        startTimeMinutes === endTimeMinutes
      ) {
        return res.status(400).json({
          success: false,
          message:
            "startTime and endTime cannot be the same",
        });
      }

      const enableAttendance =
        updateBody[
          "attendanceSettings.enableAttendance"
        ];

      if (
        enableAttendance !== undefined &&
        typeof enableAttendance !==
          "boolean"
      ) {
        return res.status(400).json({
          success: false,
          message:
            "enableAttendance must be boolean",
          });
      }

      if (
        updateBody.userAttendanceSettings
      ) {
        const existingSettings =
          await Settings.findOne();

        const existingSchedules =
          existingSettings?.userAttendanceSettings?.map(
            (schedule: any) =>
              schedule.toObject
                ? schedule.toObject()
                : schedule,
          ) || [];

        const schedulesMap = new Map(
          existingSchedules.map(
            (schedule: any) => [
              schedule.userId.toString(),
              schedule,
            ],
          ),
        );

        updateBody.userAttendanceSettings.forEach(
          (schedule: any) => {
            schedulesMap.set(
              schedule.userId.toString(),
              schedule,
            );
          },
        );

        updateBody.userAttendanceSettings =
          Array.from(
            schedulesMap.values(),
          );
      }

      const settings =
        await Settings.findOneAndUpdate(
          {},
          {
            $set: updateBody,
          },
          {
            new: true,
            upsert: true,
            setDefaultsOnInsert: true,
          },
        );

      return successResponse(
        res,
        settings,
        "Settings saved successfully",
      );
    } catch (error) {
      return controllerHandleError(
        error,
        res,
      );
    }
  });

export const createAttendanceSettings =
  createSettings;
