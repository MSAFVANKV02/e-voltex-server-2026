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
  registeredUser: mongoose.Types.ObjectId
  currentUser: mongoose.Types.ObjectId
  branchId?: mongoose.Types.ObjectId
  workStatus: JobCardWorkStatus
  workStatusUpdatedAt: Date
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

    registeredUser: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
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

  if (jobCard.jobCardId) {
    return
  }

  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, "0")
  const day = String(now.getDate()).padStart(2, "0")
  const datePrefix = `${year}${month}${day}`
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
})

JobCardSchema.pre("save", function () {
  const jobCard = this as IJobCard

  if (jobCard.isModified("workStatus")) {
    jobCard.workStatusUpdatedAt = new Date()
  }
})

JobCardSchema.index({ registeredUser: 1, createdAt: -1 })
JobCardSchema.index({ currentUser: 1, workStatus: 1 })

export const JobCard = mongoose.model<IJobCard>("JobCard", JobCardSchema)
