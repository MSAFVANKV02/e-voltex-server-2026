import mongoose, { Schema, Document } from "mongoose"
import { ComplaintStatus } from "./jobCardEnums.js"

export interface IJobCardComplaint extends Document {
  jobCard: mongoose.Types.ObjectId
  parts: mongoose.Types.ObjectId[]
  title: string
  description: string
  reportedBy: "CUSTOMER" | "TECHNICIAN" | "SYSTEM"
  status: ComplaintStatus
  observation?: string
  resolution?: string
  createdAt: Date
  updatedAt: Date
}

const JobCardComplaintSchema = new Schema<IJobCardComplaint>(
  {
    jobCard: {
      type: Schema.Types.ObjectId,
      ref: "JobCard",
      required: true,
      index: true,
    },
    parts: {
      type: [
        {
          type: Schema.Types.ObjectId,
          ref: "JobCardPart",
        },
      ],
      default: [],
    },

    title: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      required: true,
      trim: true,
    },

    reportedBy: {
      type: String,
      enum: ["CUSTOMER", "TECHNICIAN", "SYSTEM"],
      default: "CUSTOMER",
    },

    status: {
      type: String,
      enum: Object.values(ComplaintStatus),
      default: ComplaintStatus.OPEN,
    },

    observation: {
      type: String,
      trim: true,
    },

    resolution: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  },
)

JobCardComplaintSchema.index({ jobCard: 1, status: 1 })

export const JobCardComplaint = mongoose.model<IJobCardComplaint>(
  "JobCardComplaint",
  JobCardComplaintSchema,
)
