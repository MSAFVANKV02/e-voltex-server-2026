import mongoose, { Schema, Document } from "mongoose"
import { JobCardPriority } from "./jobCardEnums.js"

export interface IJobCardServiceInfo extends Document {
  jobCard: mongoose.Types.ObjectId
  serviceType: "GENERAL_SERVICE" | "REPAIR" | "BREAKDOWN" | "ACCIDENT" | "WARRANTY" | "RECALL" | "INSTALLATION"
  priority: JobCardPriority
  estimatedDeliveryDate?: Date
  promisedDeliveryDate?: Date
  technicianId?: mongoose.Types.ObjectId
  advisorId?: mongoose.Types.ObjectId
  bayNumber?: string
  createdAt: Date
  updatedAt: Date
}

const JobCardServiceInfoSchema = new Schema<IJobCardServiceInfo>(
  {
    jobCard: {
      type: Schema.Types.ObjectId,
      ref: "JobCard",
      required: true,
      unique: true,
      index: true,
    },

    serviceType: {
      type: String,
      enum: ["GENERAL_SERVICE", "REPAIR", "BREAKDOWN", "ACCIDENT", "WARRANTY", "RECALL", "INSTALLATION"],
      required: true,
    },

    priority: {
      type: String,
      enum: Object.values(JobCardPriority),
      default: JobCardPriority.MEDIUM,
    },

    estimatedDeliveryDate: {
      type: Date,
    },

    promisedDeliveryDate: {
      type: Date,
    },

    technicianId: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },

    advisorId: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },

    bayNumber: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  },
)

export const JobCardServiceInfo = mongoose.model<IJobCardServiceInfo>(
  "JobCardServiceInfo",
  JobCardServiceInfoSchema,
)
