import mongoose, { Schema, Document } from "mongoose"

export interface IJobCardBilling extends Document {
  jobCard: mongoose.Types.ObjectId
  partsTotal: number
  labourTotal: number
  discountAmount: number
  taxAmount: number
  grandTotal: number
  paidAmount: number
  paymentStatus: "UNPAID" | "PARTIAL" | "PAID"
  createdAt: Date
  updatedAt: Date
}

const JobCardBillingSchema = new Schema<IJobCardBilling>(
  {
    jobCard: {
      type: Schema.Types.ObjectId,
      ref: "JobCard",
      required: true,
      unique: true,
      index: true,
    },

    partsTotal: {
      type: Number,
      default: 0,
      min: 0,
    },

    labourTotal: {
      type: Number,
      default: 0,
      min: 0,
    },

    discountAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    taxAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    grandTotal: {
      type: Number,
      default: 0,
      min: 0,
    },

    paidAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    paymentStatus: {
      type: String,
      enum: ["UNPAID", "PARTIAL", "PAID"],
      default: "UNPAID",
    },
  },
  {
    timestamps: true,
  },
)

export const JobCardBilling = mongoose.model<IJobCardBilling>(
  "JobCardBilling",
  JobCardBillingSchema,
)
