import mongoose, { Schema, Document } from "mongoose"

// =====================================================
// ================= BRANCH MODEL ======================
// =====================================================

export interface IBranch extends Document {
  branchName: string
  branchId: string
  managerId?: mongoose.Types.ObjectId

  locationEnabled: boolean

  attendanceRadius: number

  location: {
    address: string
    lat: number
    lng: number
  }

  createdAt: Date
  updatedAt: Date
}

const BranchSchema = new Schema<IBranch>(
  {
    branchName: {
      type: String,
      required: true,
      trim: true,
    },
    branchId: {
      type: String,
      unique: true,
      index: true,
    },

    managerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },

    locationEnabled: {
      type: Boolean,
      default: true,
    },

    attendanceRadius: {
      type: Number,
      default: 100,
    },

    location: {
      address: {
        type: String,
        trim: true,
      },

      lat: {
        type: Number,
      },

      lng: {
        type: Number,
      },
    },
  },
  {
    timestamps: true,
  },
)

BranchSchema.pre("save", async function () {
  if (!this.isNew || this.branchId) {
    return
  }

  const today = new Date()

  const date =
    today.getFullYear().toString() +
    String(today.getMonth() + 1).padStart(2, "0") +
    String(today.getDate()).padStart(2, "0")

  const prefix = `BR_${date}_`

  const lastBranch = await Branch.findOne({
    branchId: {
      $regex: `^${prefix}`,
    },
  })
    .sort({ branchId: -1 })
    .select("branchId")

  let sequence = 1

  if (lastBranch?.branchId) {
    sequence = Number(lastBranch.branchId.split("_").pop()) + 1
  }

  this.branchId = `${prefix}${String(sequence).padStart(2, "0")}`
})
export const Branch = mongoose.model<IBranch>("Branch", BranchSchema)
