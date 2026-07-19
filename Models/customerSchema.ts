import mongoose, { Document, Schema } from "mongoose"

export interface ICustomer extends Document {
  name: string
  mobile: string
  email?: string
  alternatePhone?: string
  address?: string
  city?: string
  state?: string
  pinCode?: string
  notes?: string
  branchId?: mongoose.Types.ObjectId
  vehicles: {
    registrationNumber: string
    vinNumber?: string
    vehicleType?: "SCOOTER" | "BIKE" | "CAR" | "AUTO" | "LOADER" | "OTHER"
    make?: string
    vehicleModel?: string
    variant?: string
    color?: string
    batteryNumber?: string
    motorNumber?: string
    chargerNumber?: string
    controllerNumber?: string
    warrantyStatus?: "IN_WARRANTY" | "OUT_OF_WARRANTY" | "UNKNOWN"
    addedAt?: Date
    updatedAt?: Date
  }[]
  createdBy?: mongoose.Types.ObjectId
  createdAt: Date
  updatedAt: Date
}

const CustomerSchema = new Schema<ICustomer>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },

    mobile: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
    },

    email: {
      type: String,
      lowercase: true,
      trim: true,
      sparse: true,
      index: true,
    },

    alternatePhone: {
      type: String,
      trim: true,
    },

    address: {
      type: String,
      trim: true,
    },

    city: {
      type: String,
      trim: true,
    },

    state: {
      type: String,
      trim: true,
    },

    pinCode: {
      type: String,
      trim: true,
    },

    notes: {
      type: String,
      trim: true,
    },

    branchId: {
      type: Schema.Types.ObjectId,
      ref: "Branch",
      index: true,
    },

    vehicles: [
      {
        registrationNumber: {
          type: String,
          required: true,
          uppercase: true,
          trim: true,
        },
        vinNumber: {
          type: String,
          uppercase: true,
          trim: true,
        },
        vehicleType: {
          type: String,
          enum: ["SCOOTER", "BIKE", "CAR", "AUTO", "LOADER", "OTHER"],
        },
        make: {
          type: String,
          trim: true,
        },
        vehicleModel: {
          type: String,
          trim: true,
        },
        variant: {
          type: String,
          trim: true,
        },
        color: {
          type: String,
          trim: true,
        },
        batteryNumber: {
          type: String,
          trim: true,
        },
        motorNumber: {
          type: String,
          trim: true,
        },
        chargerNumber: {
          type: String,
          trim: true,
        },
        controllerNumber: {
          type: String,
          trim: true,
        },
        warrantyStatus: {
          type: String,
          enum: ["IN_WARRANTY", "OUT_OF_WARRANTY", "UNKNOWN"],
          default: "UNKNOWN",
        },
        addedAt: {
          type: Date,
          default: Date.now,
        },
        updatedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],

    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
  },
)

CustomerSchema.index({ "vehicles.registrationNumber": 1 })
CustomerSchema.index({ branchId: 1, createdAt: -1 })

export const Customer = mongoose.model<ICustomer>("Customer", CustomerSchema)
