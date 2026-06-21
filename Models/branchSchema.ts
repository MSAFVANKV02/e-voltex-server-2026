import mongoose, { Schema, Document } from "mongoose"

// =====================================================
// ================= BRANCH MODEL ======================
// =====================================================

export interface IBranch extends Document {
  branchName: string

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

export const Branch = mongoose.model<IBranch>("Branch", BranchSchema)
