import { asyncHandler, successResponse } from "../../utils/asyncHandler.js"
import mongoose from "mongoose"
import { controllerHandleError } from "../../errors/controllerErrorHandler.js"
import { Branch } from "../../Models/branchSchema.js"
import { Customer } from "../../Models/customerSchema.js"
import {
  JobCard,
  JobCardWorkStatus,
} from "../../Models/job-cards/jobCardPrimarySchema.js"
import { JobCardVehicleDetails } from "../../Models/job-cards/jobCardVehicleDetailsSchema.js"
import { JobCardComplaint } from "../../Models/job-cards/jobCardComplaintSchema.js"
import { JobCardServiceInfo } from "../../Models/job-cards/jobCardServiceInfoSchema.js"
import { JobCardBatteryHealth } from "../../Models/job-cards/jobCardBatteryHealthSchema.js"
import { JobCardStatusHistory } from "../../Models/job-cards/jobCardStatusHistorySchema.js"
import { JobCardPart } from "../../Models/job-cards/jobCardPartSchema.js"
import { JobCardLabour } from "../../Models/job-cards/jobCardLabourSchema.js"
import { JobCardBilling } from "../../Models/job-cards/jobCardBillingSchema.js"
import { UserRole, UserSubRole, Users } from "../../Models/userSchema.js"
import {
  UserActionEnum,
  UserCategoryEnum,
  UserTypeEnum,
} from "../../Models/notifications/notification-enum.js"
import { createNotification } from "../../helpers/notifications/createNotification.js"
import { sendMail } from "../../utils/sendMail.js"
import { jobCardCaseCreatedTemplate } from "../../templates/emailTemplates.js"
import {
  ensureJobCardExists,
  ensureUserExists,
  getJobCardFullDetails,
  getLoggedInUserId,
  validateObjectId,
} from "./jobCardUtils.js"
import {
  getServiceRequests,
  openServiceRequest,
  startJobCardWork,
} from "./jobCardWorkflowService.js"

const normalizeCustomerBelongings = (customerBelongings: any) => {
  if (customerBelongings === undefined) {
    return []
  }

  if (!Array.isArray(customerBelongings)) {
    throw new Error("customerBelongings must be an array of strings")
  }

  return customerBelongings
    .map((item) => item?.toString().trim())
    .filter(Boolean)
}

const normalizePhone = (value: any) => value?.toString().replace(/\D/g, "")

const normalizeEmail = (value: any) => {
  const email = value?.toString().trim().toLowerCase()

  if (!email) return null

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

  if (!emailRegex.test(email)) {
    throw new Error("Please enter a valid customer email address")
  }

  return email
}

const getValidOptionalObjectId = (value: any) => {
  const objectId = value?._id || value?.id || value
  const normalizedObjectId = objectId?.toString().trim()

  return mongoose.Types.ObjectId.isValid(normalizedObjectId)
    ? normalizedObjectId
    : null
}

const buildCustomerVehiclePayload = (vehicleDetails: any) => {
  const registrationNumber = vehicleDetails?.registrationNumber
    ?.toString()
    .trim()
    .toUpperCase()

  if (!registrationNumber) {
    return null
  }

  return {
    registrationNumber,
    vinNumber: vehicleDetails.vinNumber,
    vehicleType: vehicleDetails.vehicleType,
    make: vehicleDetails.make,
    vehicleModel: vehicleDetails.vehicleModel,
    variant: vehicleDetails.variant,
    color: vehicleDetails.color,
    batteryNumber: vehicleDetails.batteryNumber,
    motorNumber: vehicleDetails.motorNumber,
    chargerNumber: vehicleDetails.chargerNumber,
    controllerNumber: vehicleDetails.controllerNumber,
    warrantyStatus: vehicleDetails.warrantyStatus,
    updatedAt: new Date(),
  }
}

const attachVehicleToCustomer = (customer: any, vehicleDetails: any) => {
  const vehiclePayload = buildCustomerVehiclePayload(vehicleDetails)

  if (!vehiclePayload) return

  const vehicles = Array.isArray(customer.vehicles) ? customer.vehicles : []
  const existingVehicle = vehicles.find(
    (vehicle: any) =>
      vehicle.registrationNumber?.toString().toUpperCase() ===
      vehiclePayload.registrationNumber,
  )

  if (existingVehicle) {
    Object.assign(existingVehicle, vehiclePayload)
    return
  }

  vehicles.push({
    ...vehiclePayload,
    addedAt: new Date(),
  })
  customer.vehicles = vehicles
}

const resolveCaseCustomer = async ({
  customerDetails,
  vehicleDetails,
  createdBy,
  branchId,
}: any) => {
  if (!customerDetails) {
    throw new Error("customerDetails required")
  }

  const name = customerDetails.name?.toString().trim()
  const phone = normalizePhone(customerDetails.mobile || customerDetails.phone)
  const email = normalizeEmail(customerDetails.email)

  if (!name) {
    throw new Error("customerDetails.name required")
  }

  if (!phone || !/^\d{10}$/.test(phone)) {
    throw new Error("customerDetails.mobile must be 10 digits")
  }

  if (email) {
    const emailOwner = await Customer.findOne({ email })

    if (emailOwner && emailOwner.mobile !== phone) {
      throw new Error("Customer email already exists with another customer")
    }
  }

  let customer = await Customer.findOne({ mobile: phone })

  if (!customer) {
    customer = new Customer({
      name,
      mobile: phone,
      email,
      branchId: branchId || null,
      createdBy,
    })
  }

  customer.name = name || customer.name
  customer.email = email || customer.email
  customer.branchId = customer.branchId || branchId || null
  customer.alternatePhone =
    normalizePhone(customerDetails.alternatePhone) || customer.alternatePhone
  customer.address =
    customerDetails.address ||
    customerDetails.location?.address ||
    customer.address
  customer.city = customerDetails.city || customer.city
  customer.state = customerDetails.state || customer.state
  customer.pinCode = customerDetails.pinCode || customer.pinCode
  customer.notes = customerDetails.notes || customer.notes

  attachVehicleToCustomer(customer, vehicleDetails)
  await customer.save()

  return customer
}

const getCaseNotificationRecipients = async (branchId: any) => {
  const [branch, superAdmins, branchManagers] = await Promise.all([
    branchId ? Branch.findById(branchId).populate("managerId") : null,
    Users.find({ role: UserRole.SUPER_ADMIN }),
    branchId
      ? Users.find({
          branchId,
          subRole: UserSubRole.BRANCH_MANAGER,
        })
      : [],
  ])

  const recipientsById = new Map<string, any>()

  const addRecipient = (user: any) => {
    if (user?._id) {
      recipientsById.set(String(user._id), user)
    }
  }

  addRecipient((branch as any)?.managerId)
  superAdmins.forEach(addRecipient)
  branchManagers.forEach(addRecipient)

  return {
    branch,
    recipients: Array.from(recipientsById.values()),
  }
}

const notifyCaseCreated = async ({
  jobCard,
  customer,
  vehicleDetails,
  branchId,
}: any) => {
  try {
    const { branch, recipients } = await getCaseNotificationRecipients(branchId)
    const branchName = (branch as any)?.branchName || "-"
    const subject = `New Service Case Created - ${jobCard.jobCardNumber}`
    const message = `New service case ${jobCard.jobCardNumber} created for ${customer.name}`

    await Promise.all(
      recipients.map(async (recipient: any) => {
        await Promise.all([
          recipient.email
            ? sendMail({
                emailTo: recipient.email,
                subject,
                template: jobCardCaseCreatedTemplate,
                data: {
                  recipientName: recipient.name,
                  caseNumber: jobCard.caseNumber,
                  jobCardNumber: jobCard.jobCardNumber,
                  customerName: customer.name,
                  customerPhone: customer.mobile,
                  vehicleNumber: vehicleDetails?.registrationNumber,
                  branchName,
                  createdAt: new Date(jobCard.createdAt).toLocaleString(
                    "en-IN",
                  ),
                },
              })
            : null,
          createNotification({
            userId: recipient._id,
            action: UserActionEnum.JOB_CARD_CREATED,
            recipientType:
              recipient.role === UserRole.SUPER_ADMIN
                ? UserTypeEnum.SUPER_ADMIN
                : recipient.role === UserRole.ADMIN
                  ? UserTypeEnum.ADMIN
                  : UserTypeEnum.STAFF,
            category: UserCategoryEnum.JOB_CARD,
            message,
            metadata: {
              jobCardId: jobCard._id,
              caseNumber: jobCard.caseNumber,
              jobCardNumber: jobCard.jobCardNumber,
              customerId: customer._id,
              branchId,
            },
          }),
        ])
      }),
    )
  } catch (error: any) {
    console.error("Case creation notification error:", error?.message || error)
  }
}

// =====================================================
// ================= CREATE JOB CARD ===================
// =====================================================

export const createJobCard = asyncHandler(async (req: any, res: any) => {
  try {
    const createdBy = getLoggedInUserId(req)
    const {
      assignTo,
      branchId,
      customerDetails,
      customerNotes,
      customerBelongings,
      internalNotes,
      images,
      vehicleDetails,
      complaints,
      serviceInfo,
      batteryHealth,
    } = req.body ?? {}

    await ensureUserExists(createdBy, "created user")

    const assignedUserId = getValidOptionalObjectId(assignTo)
    const currentUserId = assignedUserId || createdBy

    if (assignedUserId) {
      await ensureUserExists(assignedUserId, "assigned user")
    }

    if (!vehicleDetails) {
      return res.status(400).json({
        success: false,
        message: "vehicleDetails required",
      })
    }

    const customer = await resolveCaseCustomer({
      customerDetails,
      vehicleDetails,
      createdBy,
      branchId,
    })

    const jobCard = await JobCard.create({
      registeredUser: createdBy,
      customer: customer._id,
      currentUser: currentUserId,
      branchId,
      customerNotes,
      customerBelongings: normalizeCustomerBelongings(customerBelongings),
      internalNotes,
      images: Array.isArray(images) ? images : [],
      createdBy,
      workStatus: JobCardWorkStatus.CREATED,
    })

    await Promise.all([
      JobCardVehicleDetails.create({
        ...vehicleDetails,
        jobCard: jobCard._id,
      }),
      serviceInfo
        ? JobCardServiceInfo.create({
            ...serviceInfo,
            jobCard: jobCard._id,
            technicianId: serviceInfo.technicianId || currentUserId,
            advisorId: serviceInfo.advisorId || createdBy,
          })
        : null,
      batteryHealth
        ? JobCardBatteryHealth.create({
            ...batteryHealth,
            jobCard: jobCard._id,
          })
        : null,
      Array.isArray(complaints) && complaints.length > 0
        ? JobCardComplaint.insertMany(
            complaints.map((complaint: any) => ({
              ...complaint,
              jobCard: jobCard._id,
            })),
          )
        : null,
      JobCardStatusHistory.create({
        jobCard: jobCard._id,
        status: JobCardWorkStatus.CREATED,
        updatedBy: createdBy,
        currentWorker: currentUserId,
        remarks: "Job card created",
      }),
    ])

    const data = await getJobCardFullDetails(jobCard._id)

    await notifyCaseCreated({
      jobCard,
      customer,
      vehicleDetails,
      branchId,
    })

    return successResponse(res, data, "Job card created successfully")
  } catch (error) {
    return controllerHandleError(error, res)
  }
})

// =====================================================
// ================= GET JOB CARDS =====================
// =====================================================

export const getJobCards = asyncHandler(async (req: any, res: any) => {
  try {
    const { workStatus, currentUser, registeredUser, branchId } =
      req.query ?? {}
    const filter: any = {}

    if (workStatus) filter.workStatus = workStatus
    if (currentUser) filter.currentUser = currentUser
    if (registeredUser) filter.registeredUser = registeredUser
    if (branchId) filter.branchId = branchId

    const jobCards = await JobCard.find(filter)
      .populate("registeredUser", "name phone email role employeeId")
      .populate("customer")
      .populate("currentUser", "name phone email role employeeId")
      .sort({ createdAt: -1 })

    return successResponse(res, { jobCards }, "Job cards listed successfully")
  } catch (error) {
    return controllerHandleError(error, res)
  }
})

export const getJobCardById = asyncHandler(async (req: any, res: any) => {
  try {
    const data = await getJobCardFullDetails(req.params.jobCardId)

    return successResponse(res, data, "Job card details listed successfully")
  } catch (error) {
    return controllerHandleError(error, res)
  }
})

export const listServiceRequests = asyncHandler(async (req: any, res: any) => {
  try {
    const data = await getServiceRequests(req.query)

    return successResponse(res, data, "Service requests listed successfully")
  } catch (error) {
    return controllerHandleError(error, res)
  }
})

export const getServiceRequestById = asyncHandler(
  async (req: any, res: any) => {
    try {
      const data = await openServiceRequest(req.params.jobCardId)

      return successResponse(res, data, "Service request opened successfully")
    } catch (error) {
      return controllerHandleError(error, res)
    }
  },
)

export const startJobCard = asyncHandler(async (req: any, res: any) => {
  try {
    const startedBy = getLoggedInUserId(req)
    const data = await startJobCardWork(req.params.jobCardId, startedBy)

    return successResponse(res, data, "Job card work started successfully")
  } catch (error) {
    return controllerHandleError(error, res)
  }
})

// =====================================================
// ================= UPDATE JOB CARD ===================
// =====================================================

export const updateJobCard = asyncHandler(async (req: any, res: any) => {
  try {
    const updatedBy = getLoggedInUserId(req)
    const {
      customerNotes,
      customerBelongings,
      internalNotes,
      images,
      branchId,
      vehicleDetails,
      serviceInfo,
      batteryHealth,
    } = req.body ?? {}

    await ensureUserExists(updatedBy, "updated user")

    const jobCard = await ensureJobCardExists(req.params.jobCardId)

    if (customerNotes !== undefined) jobCard.customerNotes = customerNotes
    if (customerBelongings !== undefined) {
      jobCard.customerBelongings =
        normalizeCustomerBelongings(customerBelongings)
    }
    if (internalNotes !== undefined) jobCard.internalNotes = internalNotes
    if (images !== undefined)
      jobCard.images = Array.isArray(images) ? images : []
    if (branchId !== undefined) jobCard.branchId = branchId

    jobCard.updatedBy = updatedBy

    await jobCard.save()

    await Promise.all([
      vehicleDetails
        ? JobCardVehicleDetails.findOneAndUpdate(
            { jobCard: jobCard._id },
            { ...vehicleDetails, jobCard: jobCard._id },
            { upsert: true, new: true, runValidators: true },
          )
        : null,
      serviceInfo
        ? JobCardServiceInfo.findOneAndUpdate(
            { jobCard: jobCard._id },
            { ...serviceInfo, jobCard: jobCard._id },
            { upsert: true, new: true, runValidators: true },
          )
        : null,
      batteryHealth
        ? JobCardBatteryHealth.findOneAndUpdate(
            { jobCard: jobCard._id },
            { ...batteryHealth, jobCard: jobCard._id },
            { upsert: true, new: true, runValidators: true },
          )
        : null,
    ])

    const data = await getJobCardFullDetails(jobCard._id)

    return successResponse(res, data, "Job card updated successfully")
  } catch (error) {
    return controllerHandleError(error, res)
  }
})

// =====================================================
// ============== ASSIGN / HANDOFF WORK ================
// =====================================================

export const assignJobCard = asyncHandler(async (req: any, res: any) => {
  try {
    const updatedBy = getLoggedInUserId(req)
    const { assignTo, remarks } = req.body ?? {}

    await ensureUserExists(updatedBy, "updated user")
    await ensureUserExists(assignTo, "assigned user")

    const jobCard = await ensureJobCardExists(req.params.jobCardId)
    const previousWorker = jobCard.currentUser

    jobCard.currentUser = assignTo
    jobCard.updatedBy = updatedBy
    await jobCard.save()

    await JobCardStatusHistory.create({
      jobCard: jobCard._id,
      previousStatus: jobCard.workStatus,
      status: jobCard.workStatus,
      updatedBy,
      previousWorker,
      currentWorker: assignTo,
      remarks: remarks || "Job card assigned",
    })

    const data = await getJobCardFullDetails(jobCard._id)

    return successResponse(res, data, "Job card assigned successfully")
  } catch (error) {
    return controllerHandleError(error, res)
  }
})

export const updateJobCardStatus = asyncHandler(async (req: any, res: any) => {
  try {
    const updatedBy = getLoggedInUserId(req)
    const { workStatus, remarks, reason, assignTo } = req.body ?? {}

    await ensureUserExists(updatedBy, "updated user")

    if (!Object.values(JobCardWorkStatus).includes(workStatus)) {
      return res.status(400).json({
        success: false,
        message: "Invalid workStatus",
      })
    }

    const jobCard = await ensureJobCardExists(req.params.jobCardId)
    const previousStatus = jobCard.workStatus
    const previousWorker = jobCard.currentUser

    if (assignTo) {
      await ensureUserExists(assignTo, "assigned user")
      jobCard.currentUser = assignTo
    }

    jobCard.workStatus = workStatus
    jobCard.updatedBy = updatedBy
    await jobCard.save()

    await JobCardStatusHistory.create({
      jobCard: jobCard._id,
      previousStatus,
      status: workStatus,
      updatedBy,
      previousWorker,
      currentWorker: jobCard.currentUser,
      remarks,
      reason,
    })

    const data = await getJobCardFullDetails(jobCard._id)

    return successResponse(res, data, "Job card status updated successfully")
  } catch (error) {
    return controllerHandleError(error, res)
  }
})

// =====================================================
// ================= DELETE JOB CARD ===================
// =====================================================

export const deleteJobCard = asyncHandler(async (req: any, res: any) => {
  try {
    const { jobCardId } = req.params

    validateObjectId(jobCardId, "job card id")

    const jobCard = await JobCard.findById(jobCardId)

    if (!jobCard) {
      throw new Error("Job card not found")
    }

    await Promise.all([
      JobCardVehicleDetails.deleteOne({ jobCard: jobCardId }),
      JobCardComplaint.deleteMany({ jobCard: jobCardId }),
      JobCardServiceInfo.deleteOne({ jobCard: jobCardId }),
      JobCardBatteryHealth.deleteOne({ jobCard: jobCardId }),
      JobCardStatusHistory.deleteMany({ jobCard: jobCardId }),
      JobCardPart.deleteMany({ jobCard: jobCardId }),
      JobCardLabour.deleteMany({ jobCard: jobCardId }),
      JobCardBilling.deleteOne({ jobCard: jobCardId }),
      JobCard.deleteOne({ _id: jobCardId }),
    ])

    return successResponse(res, { jobCardId }, "Job card deleted successfully")
  } catch (error) {
    return controllerHandleError(error, res)
  }
})
