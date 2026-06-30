import mongoose, { Schema, Document } from "mongoose"
import { JobCardWorkStatus } from "./jobCardEnums.js"

export interface IJobCardStatusHistory extends Document {
  jobCard: mongoose.Types.ObjectId
  status: JobCardWorkStatus
  updatedBy: mongoose.Types.ObjectId
  statusUpdatedAt: Date
  remarks?: string
  createdAt: Date
  updatedAt: Date
}

const JobCardStatusHistorySchema = new Schema<IJobCardStatusHistory>(
  {
    jobCard: {
      type: Schema.Types.ObjectId,
      ref: "JobCard",
      required: true,
      index: true,
    },

    status: {
      type: String,
      enum: Object.values(JobCardWorkStatus),
      required: true,
    },

    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    statusUpdatedAt: {
      type: Date,
      default: Date.now,
    },

    remarks: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  },
)

JobCardStatusHistorySchema.index({ jobCard: 1, statusUpdatedAt: -1 })

export const JobCardStatusHistory = mongoose.model<IJobCardStatusHistory>(
  "JobCardStatusHistory",
  JobCardStatusHistorySchema,
)
