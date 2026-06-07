import mongoose, { Schema, Document } from "mongoose";

export enum UserRole {
  ADMIN = "admin",
  BRANCH_MANAGER = "branch_manager",
  TECHNICIAN = "technician",
  ACCOUNTANT = "accountant",
  STAFF = "staff",
}

export interface IUser extends Document {
  name: string;
  email?: string;
  phone: string;
  password: string;

  role: UserRole;

  employeeId: string;

  branchId?: mongoose.Types.ObjectId;

  profileImage?: string;

  isActive: boolean;

  lastLogin?: Date;

  createdBy?: mongoose.Types.ObjectId;

  activationToken?: string;

  forgotPasswordOtp?: string;
  forgotPasswordOtpExpiry?: Date;

  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      lowercase: true,
      trim: true,
    },

    phone: {
      type: String,
      required: true,
      unique: true,
    },

    password: {
      type: String,
      required: true,
      select: false,
    },

    role: {
      type: String,
      enum: Object.values(UserRole),
      required: true,
    },

    employeeId: {
      type: String,
      unique: true,
      required: true,
    },

    branchId: {
      type: Schema.Types.ObjectId,
      ref: "Branch",
    },

    profileImage: {
      type: String,
    },

    isActive: {
      type: Boolean,
      default: false,
    },

    lastLogin: {
      type: Date,
    },

    forgotPasswordOtp: {
      type: String,
    },

    forgotPasswordOtpExpiry: {
      type: Date,
    },

    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    activationToken: {
      type: String,
    },
  },
  {
    timestamps: true,
  },
);

export default mongoose.model<IUser>("User", UserSchema);
