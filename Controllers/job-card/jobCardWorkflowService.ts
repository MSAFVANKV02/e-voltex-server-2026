import mongoose from "mongoose"
import {
  JobCard,
  JobCardWorkStatus,
} from "../../Models/job-cards/jobCardPrimarySchema.js"
import { JobCardVehicleDetails } from "../../Models/job-cards/jobCardVehicleDetailsSchema.js"
import { JobCardComplaint } from "../../Models/job-cards/jobCardComplaintSchema.js"
import { JobCardStatusHistory } from "../../Models/job-cards/jobCardStatusHistorySchema.js"
import { JobCardPart } from "../../Models/job-cards/jobCardPartSchema.js"
import { JobCardLabour } from "../../Models/job-cards/jobCardLabourSchema.js"
import { JobCardBilling } from "../../Models/job-cards/jobCardBillingSchema.js"
import { JobCardDelivery } from "../../Models/job-cards/jobCardDeliverySchema.js"
import { Parts } from "../../Models/partsSchema.js"
import { Customer } from "../../Models/customerSchema.js"
import {
  DiscountType,
  PartAvailabilityStatus,
} from "../../Models/job-cards/jobCardEnums.js"
import { getJobCardFullDetails, validateObjectId } from "./jobCardUtils.js"

const completedStatuses = [
  JobCardWorkStatus.READY_FOR_DELIVERY,
  JobCardWorkStatus.DELIVERED,
  JobCardWorkStatus.CANCELED,
]

const startedStatuses = [
  JobCardWorkStatus.WORK_STARTED,
  JobCardWorkStatus.WORK_IN_PROGRESS,
  JobCardWorkStatus.WORK_PUSHED,
  JobCardWorkStatus.ON_HOLD,
  JobCardWorkStatus.QUALITY_CHECK,
  JobCardWorkStatus.READY_FOR_DELIVERY,
  JobCardWorkStatus.DELIVERED,
]

const escapeRegex = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

const normalizeNumber = (value: any, fallback = 0) => {
  const numberValue = Number(value)
  return Number.isFinite(numberValue) && numberValue >= 0
    ? numberValue
    : fallback
}

const isStandaloneTransactionError = (error: any) =>
  error?.message?.includes(
    "Transaction numbers are only allowed on a replica set member or mongos",
  )

const runWithOptionalTransaction = async <T>(
  callback: (session?: mongoose.ClientSession) => Promise<T>,
) => {
  const session = await mongoose.startSession()

  try {
    return await session.withTransaction(() => callback(session))
  } catch (error) {
    if (!isStandaloneTransactionError(error)) throw error

    return callback()
  } finally {
    await session.endSession()
  }
}

export const createStatusHistory = async (
  payload: any,
  options: { session?: mongoose.ClientSession } = {},
) => {
  const [history] = await JobCardStatusHistory.create([payload], {
    session: options.session,
  })

  return history
}

export const calculateSummary = async (
  jobCardId: any,
  billingInput: any = {},
  options: { session?: mongoose.ClientSession; finalizedBy?: any } = {},
) => {
  const [parts, labour, existingBilling] = await Promise.all([
    JobCardPart.find({ jobCard: jobCardId }).session(options.session || null),
    JobCardLabour.find({ jobCard: jobCardId }).session(options.session || null),
    JobCardBilling.findOne({ jobCard: jobCardId }).session(
      options.session || null,
    ),
  ])

  const billing = existingBilling || new JobCardBilling({ jobCard: jobCardId })
  const partsTotal = parts.reduce(
    (total, part: any) =>
      total + normalizeNumber(part.customerPartPrice, part.totalPrice),
    0,
  )
  const labourTotal = labour.reduce(
    (total, item: any) => total + normalizeNumber(item.charge),
    0,
  )
  const warrantyAmount = parts.reduce(
    (total, part: any) => total + normalizeNumber(part.warrantyAmount),
    0,
  )

  billing.partsTotal = partsTotal
  billing.labourTotal = labourTotal
  billing.discountType =
    billingInput.discountType ?? billing.discountType ?? DiscountType.AMOUNT
  billing.discountValue = normalizeNumber(
    billingInput.discountValue ?? billing.discountValue,
  )
  billing.taxAmount = normalizeNumber(
    billingInput.taxAmount ?? billing.taxAmount,
  )
  billing.paidAmount = normalizeNumber(
    billingInput.paidAmount ?? billing.paidAmount,
  )
  billing.warrantyDetails = {
    ...(billing.warrantyDetails || {}),
    ...(billingInput.warrantyDetails || {}),
    isWarrantyApplied:
      warrantyAmount > 0 ||
      Boolean(billingInput.warrantyDetails?.isWarrantyApplied) ||
      Boolean(billing.warrantyDetails?.isWarrantyApplied),
    warrantyAmount:
      normalizeNumber(
        billingInput.warrantyDetails?.warrantyAmount,
        warrantyAmount,
      ) || warrantyAmount,
  }

  if (options.finalizedBy) {
    billing.finalizedBy = options.finalizedBy
    billing.finalizedAt = new Date()
  }

  await billing.save({ session: options.session })

  return billing
}

export const assertCanEditJobCard = (jobCard: any) => {
  if (completedStatuses.includes(jobCard.workStatus)) {
    throw new Error("Completed job cards cannot be edited")
  }
}

export const startJobCardWork = async (jobCardId: any, userId: any) => {
  validateObjectId(jobCardId, "job card id")
  validateObjectId(userId, "user id")

  await runWithOptionalTransaction(async (session) => {
    const jobCard = await JobCard.findById(jobCardId).session(session)

    if (!jobCard) throw new Error("Job card not found")
    if (jobCard.workStatus !== JobCardWorkStatus.CREATED) {
      throw new Error("Only CREATED job cards can be started")
    }
    if (jobCard.startedAt) throw new Error("Job card work already started")

    jobCard.workStatus = JobCardWorkStatus.WORK_STARTED
    jobCard.startedAt = new Date()
    jobCard.startedBy = userId
    jobCard.updatedBy = userId
    await jobCard.save({ session })

    await createStatusHistory(
      {
        jobCard: jobCard._id,
        previousStatus: JobCardWorkStatus.CREATED,
        status: JobCardWorkStatus.WORK_STARTED,
        updatedBy: userId,
        currentWorker: jobCard.currentUser,
        remarks: "Work started",
      },
      { session },
    )
  })

  return getJobCardFullDetails(jobCardId)
}

export const addPartToJobCard = async (
  jobCardId: any,
  body: any,
  userId: any,
) => {
  validateObjectId(jobCardId, "job card id")

  let createdPart: any

  await runWithOptionalTransaction(async (session) => {
    const jobCard = await JobCard.findById(jobCardId).session(session)

    if (!jobCard) throw new Error("Job card not found")
    assertCanEditJobCard(jobCard)

    if (!startedStatuses.includes(jobCard.workStatus)) {
      throw new Error("Parts can be added only after work is started")
    }

    const inventoryPartId = body.inventoryPart || body.partId
    const quantity = normalizeNumber(body.quantity, 1) || 1
    let inventoryPart: any = null
    let availabilityStatus =
      body.availabilityStatus || PartAvailabilityStatus.AVAILABLE

    if (inventoryPartId) {
      validateObjectId(inventoryPartId, "inventory part id")

      inventoryPart = await Parts.findById(inventoryPartId).session(session)
      if (!inventoryPart) throw new Error("Inventory part not found")
      if (String(inventoryPart.branchId) !== String(jobCard.branchId)) {
        throw new Error(
          "Inventory part does not belong to this job card branch",
        )
      }
      if (inventoryPart.quantity < quantity) {
        throw new Error("Insufficient inventory stock")
      }

      inventoryPart.quantity -= quantity
      await inventoryPart.save({ session })
    }

    const warrantyType = body.warrantyType || "NORMAL"
    const unitPrice = normalizeNumber(
      body.unitPrice,
      inventoryPart?.sellingPrice ?? 0,
    )
    const labourCharge = normalizeNumber(
      body.labourCharge,
      inventoryPart?.labourCharge ?? 0,
    )
    const isWarranty = warrantyType === "STANDARD_VEHICLE_WARRANTY"

    if (isWarranty) {
      availabilityStatus = PartAvailabilityStatus.AVAILABLE
    }

    const [part] = await JobCardPart.create(
      [
        {
          ...body,
          inventoryPart: inventoryPart?._id || inventoryPartId,
          jobCard: jobCard._id,
          partName: body.partName || inventoryPart?.partName,
          partNumber: body.partNumber || inventoryPart?.sku,
          quantity,
          unitPrice,
          labourCharge,
          warrantyType,
          isWarrantyPart: isWarranty || Boolean(body.isWarrantyPart),
          availabilityStatus,
          addedBy: userId,
        },
      ],
      { session },
    )

    createdPart = part

    const complaintId = body.complaintId || body.complaint

    if (complaintId) {
      validateObjectId(complaintId, "complaint id")

      const complaint = await JobCardComplaint.findOne({
        _id: complaintId,
        jobCard: jobCard._id,
      }).session(session)

      if (!complaint) {
        throw new Error("Complaint not found")
      }

      await JobCardComplaint.updateOne(
        { _id: complaint._id },
        { $addToSet: { parts: part._id } },
        { session },
      )
    }

    if (labourCharge > 0) {
      await JobCardLabour.create(
        [
          {
            jobCard: jobCard._id,
            workName: `Labour - ${part.partName}`,
            description: `Auto labour for ${part.partName}`,
            charge: isWarranty ? 0 : labourCharge,
            assignedTo: jobCard.currentUser,
          },
        ],
        { session },
      )
    }

    await calculateSummary(jobCard._id, {}, { session })

    await createStatusHistory(
      {
        jobCard: jobCard._id,
        previousStatus: jobCard.workStatus,
        status: jobCard.workStatus,
        updatedBy: userId,
        currentWorker: jobCard.currentUser,
        remarks: `Part added: ${part.partName}`,
      },
      { session },
    )
  })

  return createdPart
}

export const updateLabourAndSummary = async (
  labourId: any,
  body: any,
  userId: any,
) => {
  validateObjectId(labourId, "labour id")

  let updatedLabour: any

  await runWithOptionalTransaction(async (session) => {
    const labour = await JobCardLabour.findById(labourId).session(session)

    if (!labour) throw new Error("Labour work not found")

    const jobCard = await JobCard.findById(labour.jobCard).session(session)
    if (!jobCard) throw new Error("Job card not found")
    assertCanEditJobCard(jobCard)

    const previousCharge = labour.charge
    Object.assign(labour, body)
    await labour.save({ session })

    updatedLabour = labour

    await calculateSummary(jobCard._id, {}, { session })

    await createStatusHistory(
      {
        jobCard: jobCard._id,
        previousStatus: jobCard.workStatus,
        status: jobCard.workStatus,
        updatedBy: userId,
        currentWorker: jobCard.currentUser,
        remarks: `Labour updated from ${previousCharge} to ${labour.charge}`,
      },
      { session },
    )
  })

  return updatedLabour
}

export const getServiceRequests = async (query: any) => {
  const { keyword, search, status, branchId } = query ?? {}
  const filter: any = {}
  const searchValue = (keyword || search)?.toString().trim()

  if (branchId) filter.branchId = branchId

  if (status) {
    const statusMap: Record<string, any> = {
      Pending: JobCardWorkStatus.CREATED,
      PENDING: JobCardWorkStatus.CREATED,
      Started: {
        $in: [
          JobCardWorkStatus.WORK_STARTED,
          JobCardWorkStatus.WORK_IN_PROGRESS,
        ],
      },
      STARTED: {
        $in: [
          JobCardWorkStatus.WORK_STARTED,
          JobCardWorkStatus.WORK_IN_PROGRESS,
        ],
      },
      Completed: {
        $in: [
          JobCardWorkStatus.READY_FOR_DELIVERY,
          JobCardWorkStatus.DELIVERED,
        ],
      },
      COMPLETED: {
        $in: [
          JobCardWorkStatus.READY_FOR_DELIVERY,
          JobCardWorkStatus.DELIVERED,
        ],
      },
      Cancelled: JobCardWorkStatus.CANCELED,
      CANCELLED: JobCardWorkStatus.CANCELED,
      CANCELED: JobCardWorkStatus.CANCELED,
    }

    filter.workStatus = statusMap[status.toString()] || status
  }

  if (searchValue) {
    const regex = new RegExp(escapeRegex(searchValue), "i")
    const [customers, vehicles] = await Promise.all([
      Customer.find({ $or: [{ name: regex }, { mobile: regex }] }).select(
        "_id",
      ),
      JobCardVehicleDetails.find({ registrationNumber: regex }).select(
        "jobCard",
      ),
    ])

    filter.$or = [
      { jobCardId: regex },
      { jobCardNumber: regex },
      { caseNumber: regex },
      { customer: { $in: customers.map((customer) => customer._id) } },
      { _id: { $in: vehicles.map((vehicle) => vehicle.jobCard) } },
    ]
  }

  const jobCards = await JobCard.find(filter)
    .populate("registeredUser", "name phone email role employeeId")
    .populate("customer")
    .populate("currentUser", "name phone email role employeeId")
    .populate("branchId", "branchName name")
    .sort({ createdAt: -1 })

  return { serviceRequests: jobCards }
}

export const openServiceRequest = async (jobCardId: any) => {
  const data = await getJobCardFullDetails(jobCardId)
  const vehicleNumber = data.vehicleDetails?.registrationNumber

  const previousRepairFilter: any = {
    _id: { $ne: data.jobCard._id },
  }

  if (data.jobCard.customer?._id) {
    previousRepairFilter.customer = data.jobCard.customer._id
  }

  const previousRepairs = await JobCard.find(previousRepairFilter)
    .populate("registeredUser", "name phone email role employeeId")
    .populate("customer")
    .populate("branchId")
    .sort({ createdAt: -1 })
    .limit(10)

  const previousVehicleRepairs = vehicleNumber
    ? await JobCardVehicleDetails.find({
        registrationNumber: vehicleNumber,
        jobCard: { $ne: data.jobCard._id },
      })
        .populate("jobCard")
        .sort({ createdAt: -1 })
        .limit(10)
    : []

  return {
    case: data.jobCard,
    customer: data.jobCard.customer,
    vehicle: data.vehicleDetails,
    statusHistory: data.statusHistory,
    customerVoice: data.complaints,
    belongings: data.jobCard.customerBelongings,
    previousRepairs,
    previousVehicleRepairs,
    summary: data.billing,
    serviceInfo: data.serviceInfo,
    batteryHealth: data.batteryHealth,
    parts: data.parts,
    labour: data.labour,
  }
}

export const deliverJobCard = async (
  jobCardId: any,
  body: any,
  userId: any,
) => {
  validateObjectId(jobCardId, "job card id")

  let delivery: any

  await runWithOptionalTransaction(async (session) => {
    const jobCard = await JobCard.findById(jobCardId).session(session)

    if (!jobCard) throw new Error("Job card not found")
    if (jobCard.workStatus !== JobCardWorkStatus.READY_FOR_DELIVERY) {
      throw new Error("Job summary must be completed before delivery")
    }

    delivery = await JobCardDelivery.findOneAndUpdate(
      { jobCard: jobCard._id },
      {
        ...body,
        jobCard: jobCard._id,
        deliveredBy: userId,
        deliveredAt: body.deliveredAt || new Date(),
      },
      { upsert: true, new: true, runValidators: true, session },
    )

    const previousStatus = jobCard.workStatus
    jobCard.workStatus = JobCardWorkStatus.DELIVERED
    jobCard.updatedBy = userId
    await jobCard.save({ session })

    await createStatusHistory(
      {
        jobCard: jobCard._id,
        previousStatus,
        status: JobCardWorkStatus.DELIVERED,
        updatedBy: userId,
        currentWorker: jobCard.currentUser,
        remarks: "Job card delivered",
      },
      { session },
    )
  })

  return delivery
}
