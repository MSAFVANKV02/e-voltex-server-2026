import mongoose from "mongoose"
import { JobCard } from "../../Models/job-cards/jobCardPrimarySchema.js"
import { JobCardVehicleDetails } from "../../Models/job-cards/jobCardVehicleDetailsSchema.js"
import { JobCardComplaint } from "../../Models/job-cards/jobCardComplaintSchema.js"
import { JobCardServiceInfo } from "../../Models/job-cards/jobCardServiceInfoSchema.js"
import { JobCardBatteryHealth } from "../../Models/job-cards/jobCardBatteryHealthSchema.js"
import { JobCardStatusHistory } from "../../Models/job-cards/jobCardStatusHistorySchema.js"
import { JobCardPart } from "../../Models/job-cards/jobCardPartSchema.js"
import { JobCardLabour } from "../../Models/job-cards/jobCardLabourSchema.js"
import { JobCardBilling } from "../../Models/job-cards/jobCardBillingSchema.js"
import { Users } from "../../Models/userSchema.js"

export const getLoggedInUserId = (req: any) => req.user?.id || req.body?.userId

export const validateObjectId = (id: any, label: string) => {
  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    throw new Error(`Invalid ${label}`)
  }
}

export const ensureUserExists = async (userId: any, label = "user") => {
  validateObjectId(userId, label)

  const user = await Users.findById(userId)

  if (!user) {
    throw new Error(`${label} not found`)
  }

  return user
}

export const ensureJobCardExists = async (jobCardId: any) => {
  validateObjectId(jobCardId, "job card id")

  const jobCard = await JobCard.findById(jobCardId)

  if (!jobCard) {
    throw new Error("Job card not found")
  }

  return jobCard
}

export const getJobCardFullDetails = async (jobCardId: any) => {
  validateObjectId(jobCardId, "job card id")

  const [
    jobCard,
    vehicleDetails,
    complaints,
    serviceInfo,
    batteryHealth,
    statusHistory,
    parts,
    labour,
    billing,
  ] = await Promise.all([
    JobCard.findById(jobCardId)
      .populate("registeredUser", "name phone email role employeeId")
      .populate("customer")
      .populate("currentUser", "name phone email role employeeId")
      .populate("createdBy", "name phone email role employeeId")
      .populate("updatedBy", "name phone email role employeeId"),
    JobCardVehicleDetails.findOne({ jobCard: jobCardId }),
    JobCardComplaint.find({ jobCard: jobCardId })
      .populate("parts")
      .sort({ createdAt: -1 }),
    JobCardServiceInfo.findOne({ jobCard: jobCardId }),
    JobCardBatteryHealth.findOne({ jobCard: jobCardId }),
    JobCardStatusHistory.find({ jobCard: jobCardId })
      .populate("updatedBy", "name phone email role employeeId")
      .populate("previousWorker", "name phone email role employeeId")
      .populate("currentWorker", "name phone email role employeeId")
      .sort({ statusUpdatedAt: -1 }),
    JobCardPart.find({ jobCard: jobCardId }).sort({ createdAt: -1 }),
    JobCardLabour.find({ jobCard: jobCardId }).sort({ createdAt: -1 }),
    JobCardBilling.findOne({ jobCard: jobCardId }),
  ])

  if (!jobCard) {
    throw new Error("Job card not found")
  }

  return {
    jobCard,
    vehicleDetails,
    complaints,
    serviceInfo,
    batteryHealth,
    statusHistory,
    parts,
    labour,
    billing,
  }
}
