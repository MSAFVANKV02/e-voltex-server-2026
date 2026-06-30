import mongoose, { Schema, Document } from "mongoose"

export interface IJobCardDelivery extends Document {
  jobCard: mongoose.Types.ObjectId
  deliveredBy?: mongoose.Types.ObjectId
  deliveredAt?: Date
  customerSignatureUrl?: string
  finalOdometerReading?: number
  remarks?: string
  createdAt: Date
  updatedAt: Date
}

const JobCardDeliverySchema = new Schema<IJobCardDelivery>(
  {
    jobCard: {
      type: Schema.Types.ObjectId,
      ref: "JobCard",
      required: true,
      unique: true,
      index: true,
    },

    deliveredBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },

    deliveredAt: {
      type: Date,
    },

    customerSignatureUrl: {
      type: String,
      trim: true,
    },

    finalOdometerReading: {
      type: Number,
      min: 0,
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

export const JobCardDelivery = mongoose.model<IJobCardDelivery>(
  "JobCardDelivery",
  JobCardDeliverySchema,
)
