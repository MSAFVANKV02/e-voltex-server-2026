import mongoose, { Schema, Document } from "mongoose"
import {
  PartApprovalStatus,
  PartAvailabilityStatus,
} from "./jobCardEnums.js"

export interface IJobCardPart extends Document {
  jobCard: mongoose.Types.ObjectId
  inventoryPart?: mongoose.Types.ObjectId
  issueTitle?: string
  issueDescription?: string
  partName: string
  partNumber?: string
  category?: string
  quantity: number
  unitPrice: number
  totalPrice: number
  labourCharge: number
  warrantyType: "NORMAL" | "STANDARD_VEHICLE_WARRANTY"
  customerPartPrice: number
  warrantyAmount: number
  isWarrantyPart: boolean
  approvalStatus: PartApprovalStatus
  availabilityStatus: PartAvailabilityStatus
  pushedReason?: string
  addedBy?: mongoose.Types.ObjectId
  addedAt: Date
  createdAt: Date
  updatedAt: Date
}

const JobCardPartSchema = new Schema<IJobCardPart>(
  {
    jobCard: {
      type: Schema.Types.ObjectId,
      ref: "JobCard",
      required: true,
      index: true,
    },

    inventoryPart: {
      type: Schema.Types.ObjectId,
      ref: "Parts",
      index: true,
    },

    issueTitle: {
      type: String,
      trim: true,
    },

    issueDescription: {
      type: String,
      trim: true,
    },

    partName: {
      type: String,
      required: true,
      trim: true,
    },

    partNumber: {
      type: String,
      trim: true,
    },

    category: {
      type: String,
      trim: true,
    },

    quantity: {
      type: Number,
      required: true,
      min: 1,
    },

    unitPrice: {
      type: Number,
      required: true,
      min: 0,
    },

    totalPrice: {
      type: Number,
      required: true,
      min: 0,
    },

    labourCharge: {
      type: Number,
      default: 0,
      min: 0,
    },

    warrantyType: {
      type: String,
      enum: ["NORMAL", "STANDARD_VEHICLE_WARRANTY"],
      default: "NORMAL",
    },

    customerPartPrice: {
      type: Number,
      default: 0,
      min: 0,
    },

    warrantyAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    isWarrantyPart: {
      type: Boolean,
      default: false,
    },

    approvalStatus: {
      type: String,
      enum: Object.values(PartApprovalStatus),
      default: PartApprovalStatus.PENDING,
    },

    availabilityStatus: {
      type: String,
      enum: Object.values(PartAvailabilityStatus),
      default: PartAvailabilityStatus.AVAILABLE,
    },

    pushedReason: {
      type: String,
      trim: true,
    },

    addedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },

    addedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  },
)

JobCardPartSchema.pre("validate", function () {
  const part = this as IJobCardPart

  part.quantity = Number(part.quantity) || 1
  part.unitPrice = Number(part.unitPrice) || 0
  part.totalPrice = part.quantity * part.unitPrice
  part.labourCharge = Number(part.labourCharge) || 0

  if (part.warrantyType === "STANDARD_VEHICLE_WARRANTY") {
    part.isWarrantyPart = true
    part.customerPartPrice = 0
    part.warrantyAmount = part.totalPrice + part.labourCharge
    return
  }

  part.customerPartPrice = part.totalPrice
  part.warrantyAmount = 0
})

JobCardPartSchema.index({ jobCard: 1, approvalStatus: 1 })
JobCardPartSchema.index({ jobCard: 1, availabilityStatus: 1 })

export const JobCardPart = mongoose.model<IJobCardPart>(
  "JobCardPart",
  JobCardPartSchema,
)
