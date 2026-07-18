import mongoose, { Schema, Document } from "mongoose"
import { JobCardWorkStatus } from "./jobCardEnums.js"

export {
  DiscountType,
  JobCardWorkStatus,
  JobCardPriority,
  ComplaintStatus,
  PartApprovalStatus,
  PartAvailabilityStatus,
} from "./jobCardEnums.js"

export interface IJobCard extends Document {
  jobCardId: string
  caseNumber?: string
  jobCardNumber?: string
  registeredUser: mongoose.Types.ObjectId
  customer?: mongoose.Types.ObjectId
  currentUser: mongoose.Types.ObjectId
  branchId?: mongoose.Types.ObjectId
  workStatus: JobCardWorkStatus
  workStatusUpdatedAt: Date
  startedAt?: Date
  startedBy?: mongoose.Types.ObjectId
  customerBelongings: string[]
  customerNotes?: string
  internalNotes?: string
  images: string[]
  createdBy: mongoose.Types.ObjectId
  updatedBy?: mongoose.Types.ObjectId
  createdAt: Date
  updatedAt: Date
}

const JobCardSchema = new Schema<IJobCard>(
  {
    jobCardId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },

    caseNumber: {
      type: String,
      unique: true,
      sparse: true,
      index: true,
      trim: true,
    },

    jobCardNumber: {
      type: String,
      unique: true,
      sparse: true,
      index: true,
      trim: true,
    },

    registeredUser: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    customer: {
      type: Schema.Types.ObjectId,
      ref: "Customer",
      index: true,
    },

    currentUser: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    branchId: {
      type: Schema.Types.ObjectId,
      ref: "Branch",
    },

    workStatus: {
      type: String,
      enum: Object.values(JobCardWorkStatus),
      default: JobCardWorkStatus.CREATED,
    },

    workStatusUpdatedAt: {
      type: Date,
      default: Date.now,
    },

    startedAt: {
      type: Date,
    },

    startedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },

    customerBelongings: [
      {
        type: String,
        trim: true,
      },
    ],

    customerNotes: {
      type: String,
      trim: true,
    },

    internalNotes: {
      type: String,
      trim: true,
    },

    images: [
      {
        type: String,
        trim: true,
      },
    ],

    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
  },
)

JobCardSchema.pre("validate", async function () {
  const jobCard = this as IJobCard

  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, "0")
  const day = String(now.getDate()).padStart(2, "0")
  const datePrefix = `${year}${month}${day}`

  if (!jobCard.caseNumber) {
    const casePrefix = `CASE_${datePrefix}_`
    const latestCase = await mongoose
      .model<IJobCard>("JobCard")
      .findOne({ caseNumber: { $regex: `^${casePrefix}` } })
      .sort({ caseNumber: -1 })
      .select("caseNumber")

    const latestCaseNumber = latestCase?.caseNumber
      ? Number(latestCase.caseNumber.replace(casePrefix, ""))
      : 0

    jobCard.caseNumber = `${casePrefix}${String(latestCaseNumber + 1).padStart(4, "0")}`
  }

  if (!jobCard.jobCardId) {
    const prefix = `JC_${datePrefix}_`
    const latestJobCard = await mongoose
      .model<IJobCard>("JobCard")
      .findOne({ jobCardId: { $regex: `^${prefix}` } })
      .sort({ jobCardId: -1 })
      .select("jobCardId")

    const latestNumber = latestJobCard?.jobCardId
      ? Number(latestJobCard.jobCardId.replace(prefix, ""))
      : 0

    jobCard.jobCardId = `${prefix}${String(latestNumber + 1).padStart(4, "0")}`
  }

  if (!jobCard.jobCardNumber) {
    jobCard.jobCardNumber = jobCard.jobCardId
  }
})

JobCardSchema.pre("save", function () {
  const jobCard = this as IJobCard

  if (jobCard.isModified("workStatus")) {
    jobCard.workStatusUpdatedAt = new Date()
  }
})

JobCardSchema.index({ registeredUser: 1, createdAt: -1 })
JobCardSchema.index({ customer: 1, createdAt: -1 })
JobCardSchema.index({ currentUser: 1, workStatus: 1 })
JobCardSchema.index({ branchId: 1, workStatus: 1, createdAt: -1 })
JobCardSchema.index({ jobCardNumber: 1, createdAt: -1 })

export const JobCard = mongoose.model<IJobCard>("JobCard", JobCardSchema)
