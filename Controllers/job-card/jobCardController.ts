import { asyncHandler, successResponse } from "../../utils/asyncHandler.js"
import { controllerHandleError } from "../../errors/controllerErrorHandler.js"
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
import {
  ensureJobCardExists,
  ensureUserExists,
  getJobCardFullDetails,
  getLoggedInUserId,
  validateObjectId,
} from "./jobCardUtils.js"

// =====================================================
// ================= CREATE JOB CARD ===================
// =====================================================

export const createJobCard = asyncHandler(async (req: any, res: any) => {
  try {
    const createdBy = getLoggedInUserId(req)
    const {
      registeredUser,
      assignTo,
      branchId,
      customerNotes,
      internalNotes,
      images,
      vehicleDetails,
      complaints,
      serviceInfo,
      batteryHealth,
    } = req.body ?? {}

    await ensureUserExists(createdBy, "created user")

    const registeredUserId = registeredUser || createdBy
    const currentUserId = assignTo || createdBy

    await ensureUserExists(registeredUserId, "registered user")
    await ensureUserExists(currentUserId, "assigned user")

    if (!vehicleDetails) {
      return res.status(400).json({
        success: false,
        message: "vehicleDetails required",
      })
    }

    const jobCard = await JobCard.create({
      registeredUser: registeredUserId,
      currentUser: currentUserId,
      branchId,
      customerNotes,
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
    const { workStatus, currentUser, registeredUser, branchId } = req.query ?? {}
    const filter: any = {}

    if (workStatus) filter.workStatus = workStatus
    if (currentUser) filter.currentUser = currentUser
    if (registeredUser) filter.registeredUser = registeredUser
    if (branchId) filter.branchId = branchId

    const jobCards = await JobCard.find(filter)
      .populate("registeredUser", "name phone email role employeeId")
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

// =====================================================
// ================= UPDATE JOB CARD ===================
// =====================================================

export const updateJobCard = asyncHandler(async (req: any, res: any) => {
  try {
    const updatedBy = getLoggedInUserId(req)
    const {
      customerNotes,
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
    if (internalNotes !== undefined) jobCard.internalNotes = internalNotes
    if (images !== undefined) jobCard.images = Array.isArray(images) ? images : []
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
