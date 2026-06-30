import mongoose, { Schema, Document } from "mongoose"

export interface IJobCardVehicleDetails extends Document {
  jobCard: mongoose.Types.ObjectId
  registrationNumber: string
  vinNumber?: string
  vehicleType: "SCOOTER" | "BIKE" | "CAR" | "AUTO" | "LOADER" | "OTHER"
  make: string
  vehicleModel: string
  variant?: string
  color?: string
  batteryNumber?: string
  motorNumber?: string
  chargerNumber?: string
  controllerNumber?: string
  odometerReading: number
  batterySocPercent?: number
  warrantyStatus: "IN_WARRANTY" | "OUT_OF_WARRANTY" | "UNKNOWN"
  createdAt: Date
  updatedAt: Date
}

const JobCardVehicleDetailsSchema = new Schema<IJobCardVehicleDetails>(
  {
    jobCard: {
      type: Schema.Types.ObjectId,
      ref: "JobCard",
      required: true,
      unique: true,
      index: true,
    },

    registrationNumber: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },

    vinNumber: {
      type: String,
      uppercase: true,
      trim: true,
    },

    vehicleType: {
      type: String,
      enum: ["SCOOTER", "BIKE", "CAR", "AUTO", "LOADER", "OTHER"],
      required: true,
    },

    make: {
      type: String,
      required: true,
      trim: true,
    },

    vehicleModel: {
      type: String,
      required: true,
      trim: true,
    },

    variant: {
      type: String,
      trim: true,
    },

    color: {
      type: String,
      trim: true,
    },

    batteryNumber: {
      type: String,
      trim: true,
    },

    motorNumber: {
      type: String,
      trim: true,
    },

    chargerNumber: {
      type: String,
      trim: true,
    },

    controllerNumber: {
      type: String,
      trim: true,
    },

    odometerReading: {
      type: Number,
      required: true,
      min: 0,
    },

    batterySocPercent: {
      type: Number,
      min: 0,
      max: 100,
    },

    warrantyStatus: {
      type: String,
      enum: ["IN_WARRANTY", "OUT_OF_WARRANTY", "UNKNOWN"],
      default: "UNKNOWN",
    },
  },
  {
    timestamps: true,
  },
)

JobCardVehicleDetailsSchema.index({ registrationNumber: 1 })

export const JobCardVehicleDetails = mongoose.model<IJobCardVehicleDetails>(
  "JobCardVehicleDetails",
  JobCardVehicleDetailsSchema,
)
