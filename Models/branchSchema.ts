import mongoose, {
  Schema,
  Document,
} from "mongoose";

// =====================================================
// ================= BRANCH MODEL ======================
// =====================================================

export interface IBranch
  extends Document {
  branchName: string;

  managerId?: mongoose.Types.ObjectId;

  address?: string;

  locationEnabled: boolean;

  attendanceRadius: number;

  location: {
    latitude: number;
    longitude: number;
  };

  createdAt: Date;
  updatedAt: Date;
}

const BranchSchema =
  new Schema<IBranch>(
    {
      branchName: {
        type: String,
        required: true,
        trim: true,
      },

      managerId: {
        type:
          Schema.Types.ObjectId,
        ref: "User",
      },

      address: {
        type: String,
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
        latitude: {
          type: Number,
          required: true,
        },

        longitude: {
          type: Number,
          required: true,
        },
      },
    },
    {
      timestamps: true,
    },
  );

export default mongoose.model<IBranch>(
  "Branch",
  BranchSchema,
);