import mongoose, { Schema, Document } from "mongoose"
import { JobCardWorkStatus } from "./jobCardEnums.js"

export interface IJobCardStatusHistory extends Document {
  jobCard: mongoose.Types.ObjectId
  previousStatus?: JobCardWorkStatus
  status: JobCardWorkStatus
  updatedBy: mongoose.Types.ObjectId
  previousWorker?: mongoose.Types.ObjectId
  currentWorker?: mongoose.Types.ObjectId
  statusUpdatedAt: Date
  remarks?: string
  reason?: string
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

    previousStatus: {
      type: String,
      enum: Object.values(JobCardWorkStatus),
    },

    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    previousWorker: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },

    currentWorker: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },

    statusUpdatedAt: {
      type: Date,
      default: Date.now,
    },

    remarks: {
      type: String,
      trim: true,
    },

    reason: {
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
