import mongoose, { Schema, Document } from "mongoose"

export enum UserRole {
  ADMIN = "ADMIN",
  SUPER_ADMIN = "SUPER_ADMIN",
  STAFF = "STAFF",
}

export enum UserSubRole {
  BRANCH_MANAGER = "BRANCH_MANAGER",
  TECHNICIAN = "TECHNICIAN",
  ACCOUNTANT = "ACCOUNTANT",
  CLIENT = "CLIENT",
  CEO = "CEO",
  PARTNER = "PARTNER",
}

export interface IUser extends Document {
  name: string
  email?: string
  phone: string
  password: string
  bloodType: "A+" | "A-" | "AB+" | "AB-" | "O+" | "O-" | "B+" | "B-"

  role: UserRole
  subRole: UserSubRole

  employeeId: string

  branchId?: mongoose.Types.ObjectId

  profileImage?: string

  location?: {
    address: string
    lat: number
    lng: number
  }

  notifications?: {
    isOn: boolean
    preferences: {
      sms: boolean
      push: boolean
      email: boolean
    }
  }

  isActive: boolean

  status: "CREATED" | "PENDING" | "ACTIVATED" | "CANCELED"

  lastLogin?: Date

  createdBy?: mongoose.Types.ObjectId

  activationToken?: string

  forgotPasswordOtp?: string
  forgotPasswordOtpExpiry?: Date

  createdAt: Date
  updatedAt: Date
}

const notificationsSchema = new mongoose.Schema({
  isOn: { type: Boolean, default: true },
  preferences: {
    sms: { type: Boolean, default: true },
    email: { type: Boolean, default: true },
    push: { type: Boolean, default: true },
  },
})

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

    notifications: notificationsSchema,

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

    subRole: {
      type: String,
      enum: Object.values(UserSubRole),
    },

    employeeId: {
      type: String,
      unique: true,
      required: true,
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

    status: {
      type: String,
      enum: ["CREATED", "PENDING", "ACTIVATED", "CANCELED"],
      default: "CREATED",
    },

    bloodType: {
      type: String,
      enum: ["A+", "A-", "AB+", "AB-", "O+", "O-", "B+", "B-"],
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
)

UserSchema.index({ name: 1 })

export const Users = mongoose.model<IUser>("User", UserSchema)
