import mongoose, { Schema, Document } from "mongoose"
import { DiscountType } from "./jobCardEnums.js"

export interface IJobCardBilling extends Document {
  jobCard: mongoose.Types.ObjectId
  partsTotal: number
  labourTotal: number
  discountAmount: number
  discountType: DiscountType
  discountValue: number
  taxAmount: number
  grandTotal: number
  paidAmount: number
  paymentStatus: "UNPAID" | "PARTIAL" | "PAID"
  warrantyDetails?: {
    isWarrantyApplied: boolean
    warrantyProvider?: string
    warrantyReference?: string
    warrantyAmount: number
    remarks?: string
  }
  pendingAmount: number
  finalizedBy?: mongoose.Types.ObjectId
  finalizedAt?: Date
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

    discountType: {
      type: String,
      enum: Object.values(DiscountType),
      default: DiscountType.AMOUNT,
    },

    discountValue: {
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

    pendingAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    paymentStatus: {
      type: String,
      enum: ["UNPAID", "PARTIAL", "PAID"],
      default: "UNPAID",
    },

    warrantyDetails: {
      isWarrantyApplied: {
        type: Boolean,
        default: false,
      },
      warrantyProvider: {
        type: String,
        trim: true,
      },
      warrantyReference: {
        type: String,
        trim: true,
      },
      warrantyAmount: {
        type: Number,
        default: 0,
        min: 0,
      },
      remarks: {
        type: String,
        trim: true,
      },
    },

    finalizedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },

    finalizedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  },
)

JobCardBillingSchema.pre("validate", function () {
  const billing = this as IJobCardBilling
  const subTotal = (Number(billing.partsTotal) || 0) + (Number(billing.labourTotal) || 0)
  const discountValue = Number(billing.discountValue) || 0
  const warrantyAmount = Number(billing.warrantyDetails?.warrantyAmount) || 0

  billing.discountAmount =
    billing.discountType === DiscountType.PERCENTAGE
      ? (subTotal * Math.min(discountValue, 100)) / 100
      : discountValue

  billing.grandTotal = Math.max(
    0,
    subTotal - billing.discountAmount - warrantyAmount + (Number(billing.taxAmount) || 0),
  )

  if ((Number(billing.paidAmount) || 0) <= 0) {
    billing.paymentStatus = "UNPAID"
  } else if ((Number(billing.paidAmount) || 0) >= billing.grandTotal) {
    billing.paymentStatus = "PAID"
  } else {
    billing.paymentStatus = "PARTIAL"
  }

  billing.pendingAmount = Math.max(
    0,
    billing.grandTotal - (Number(billing.paidAmount) || 0),
  )
})

export const JobCardBilling = mongoose.model<IJobCardBilling>(
  "JobCardBilling",
  JobCardBillingSchema,
)
