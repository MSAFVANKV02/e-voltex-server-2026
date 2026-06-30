import mongoose, { Schema, Document } from "mongoose"

export interface IJobCardBatteryHealth extends Document {
  jobCard: mongoose.Types.ObjectId
  batterySocPercent?: number
  batterySohPercent?: number
  voltage?: number
  current?: number
  cellImbalanceMv?: number
  bmsErrorCodes?: string[]
  chargerOutputVoltage?: number
  remarks?: string
  createdAt: Date
  updatedAt: Date
}

const JobCardBatteryHealthSchema = new Schema<IJobCardBatteryHealth>(
  {
    jobCard: {
      type: Schema.Types.ObjectId,
      ref: "JobCard",
      required: true,
      unique: true,
      index: true,
    },

    batterySocPercent: {
      type: Number,
      min: 0,
      max: 100,
    },

    batterySohPercent: {
      type: Number,
      min: 0,
      max: 100,
    },

    voltage: {
      type: Number,
      min: 0,
    },

    current: {
      type: Number,
    },

    cellImbalanceMv: {
      type: Number,
      min: 0,
    },

    bmsErrorCodes: [
      {
        type: String,
        trim: true,
      },
    ],

    chargerOutputVoltage: {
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

export const JobCardBatteryHealth = mongoose.model<IJobCardBatteryHealth>(
  "JobCardBatteryHealth",
  JobCardBatteryHealthSchema,
)
