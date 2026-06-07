import mongoose, { Schema, Document } from "mongoose";

export interface IAttendance extends Document {
  userId: mongoose.Types.ObjectId;
  branchId?: mongoose.Types.ObjectId;

  attendanceDate: Date;

  sessions: {
    checkIn: Date;
    checkOut?: Date;
  }[];

  totalIdleMinutes: number;

  totalWorkedMinutes: number;

  totalWorkingTime: {
    idleTime: number;
    idleTimeText: string;
    totalWorked: number;
    totalWorkedText: string;
  };

  status: "present" | "checked_out" | "absent" | "half_day";

  createdAt: Date;
  updatedAt: Date;
}

const AttendanceSchema = new Schema<IAttendance>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    branchId: {
      type: Schema.Types.ObjectId,
      ref: "Branch",
    },

    attendanceDate: {
      type: Date,
      required: true,
    },

    sessions: [
      {
        checkIn: {
          type: Date,
          required: true,
        },

        checkOut: {
          type: Date,
        },
      },
    ],

    totalIdleMinutes: {
      type: Number,
      default: 0,
    },

    totalWorkedMinutes: {
      type: Number,
      default: 0,
    },

    totalWorkingTime: {
      idleTime: {
        type: Number,
        default: 0,
      },

      idleTimeText: {
        type: String,
        default: "0S",
      },

      totalWorked: {
        type: Number,
        default: 0,
      },

      totalWorkedText: {
        type: String,
        default: "0S",
      },
    },

    status: {
      type: String,
      enum: [
        "present",
        "checked_out",
        "absent",
        "half_day",
      ],
      default: "present",
    },
  },
  {
    timestamps: true,
  },
);

AttendanceSchema.index({
  userId: 1,
  attendanceDate: 1,
});

export default mongoose.model<IAttendance>(
  "Attendance",
  AttendanceSchema,
);
