import mongoose, { Schema, Document } from "mongoose";

export enum JwtExpireType {
  HOUR = "hour",
  TIME = "time",
}

export interface ISettings extends Document {
  attendanceSettings: {
    enableAttendance: boolean;

    jwtExpiry: {
      type: "hour" | "time";
      hours: number;
      startTime: string;
      endTime: string;
    };
  };

  userAttendanceSettings: {
    userId: mongoose.Types.ObjectId;
    attendanceSettings: {
      enableAttendance: boolean;

      jwtExpiry: {
        type: "hour" | "time";
        hours: number;
        startTime: string;
        endTime: string;
      };
    };
  }[];
}

const AttendanceSettingsSchema =
  new Schema(
    {
      enableAttendance: {
        type: Boolean,
        default: true,
      },

      jwtExpiry: {
        type: {
          type: String,
          enum: Object.values(JwtExpireType),
          default: JwtExpireType.HOUR,
        },

        hours: {
          type: Number,
          default: 8,
        },

        startTime: {
          type: String,
          default: "09:00",
        },

        endTime: {
          type: String,
          default: "18:00",
        },
      },
    },
    {
      _id: false,
    },
  );

const SettingsSchema = new Schema<ISettings>(
  {
    attendanceSettings: {
      type: AttendanceSettingsSchema,
      default: () => ({}),
    },

    userAttendanceSettings: [
      {
        userId: {
          type: Schema.Types.ObjectId,
          ref: "User",
          required: true,
        },

        attendanceSettings: {
          type: AttendanceSettingsSchema,
          default: () => ({}),
        },
      },
    ],
  },
  {
    timestamps: true,
    strict: false,
  },
);

export default mongoose.model<ISettings>(
  "Settings",
  SettingsSchema,
);
