import mongoose, { Schema, Document } from "mongoose"

export interface IJobCardLabour extends Document {
  jobCard: mongoose.Types.ObjectId
  workName: string
  description?: string
  hours?: number
  charge: number
  assignedTo?: mongoose.Types.ObjectId
  completedAt?: Date
  createdAt: Date
  updatedAt: Date
}

const JobCardLabourSchema = new Schema<IJobCardLabour>(
  {
    jobCard: {
      type: Schema.Types.ObjectId,
      ref: "JobCard",
      required: true,
      index: true,
    },

    workName: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      trim: true,
    },

    hours: {
      type: Number,
      min: 0,
    },

    charge: {
      type: Number,
      required: true,
      min: 0,
    },

    assignedTo: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },

    completedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  },
)

JobCardLabourSchema.index({ jobCard: 1, assignedTo: 1 })

export const JobCardLabour = mongoose.model<IJobCardLabour>(
  "JobCardLabour",
  JobCardLabourSchema,
)
