import mongoose, { Document, Schema } from "mongoose"

export interface IPartsType extends Document {
  sku: string

  partName: string
  slug: string
  partDescription?: string

  brand?: string
  supplier?: string

  purchasePrice: number
  sellingPrice: number
  labourCharge: number

  quantity: number
  minimumStock: number

  branchId: mongoose.Types.ObjectId

  createdBy?: mongoose.Types.ObjectId

  createdAt: Date
  updatedAt: Date
}

export const createPartSlug = (partName: string) => {
  return partName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

const PartsSchema = new Schema<IPartsType>(
  {
    sku: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
    },

    partName: {
      type: String,
      required: true,
      trim: true,
    },

    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },

    partDescription: {
      type: String,
      trim: true,
      maxlength: 500,
    },

    brand: {
      type: String,
      trim: true,
    },

    supplier: {
      type: String,
      trim: true,
    },

    purchasePrice: {
      type: Number,
      required: true,
      min: 0,
    },

    sellingPrice: {
      type: Number,
      required: true,
      min: 0,
    },

    labourCharge: {
      type: Number,
      default: 0,
      min: 0,
    },

    quantity: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },

    minimumStock: {
      type: Number,
      default: 5,
      min: 0,
    },

    branchId: {
      type: Schema.Types.ObjectId,
      ref: "Branch",
      required: true,
      index: true,
    },

    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
  },
)

// Part names are unique inside one branch through this normalized slug.
PartsSchema.index({ branchId: 1, slug: 1 }, { unique: true })
PartsSchema.index({ branchId: 1, brand: 1 })

PartsSchema.pre("validate", async function () {
  if (this.partName) {
    this.slug = createPartSlug(this.partName)
  }

  if (!this.isNew || this.sku) {
    return
  }

  const now = new Date()

  const month = now
    .toLocaleString("en-US", {
      month: "short",
    })
    .toUpperCase()

  const year = String(now.getFullYear()).slice(-2)

  const latestPart = await Parts.findOne({}).sort({ createdAt: -1 }).select("sku")

  let nextNumber = 1

  if (latestPart?.sku) {
    const match = latestPart.sku.match(/PR_(\d+)_/)

    if (match) {
      nextNumber = Number(match[1]) + 1
    }
  }

  const serial = String(nextNumber).padStart(6, "0")

  this.sku = `PR_${serial}_${month}_${year}`
})

export const Parts = mongoose.model<IPartsType>("Parts", PartsSchema)
