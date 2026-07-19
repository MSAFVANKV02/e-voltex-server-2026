import { controllerHandleError } from "../../errors/controllerErrorHandler.js"
import Notifications from "../../Models/notifications/notificationSchema.js"
import { asyncHandler, successResponse } from "../../utils/asyncHandler.js"

export const getAuthorizedUserNotifications = asyncHandler(
  async (req: any, res: any) => {
    try {
      const { id } = req.user

      const notifications = await Notifications.find({
        user: id,
      }).sort({ createdAt: -1 })

      return successResponse(
        res,
        notifications,
        "Notification fetched successfully",
      )
    } catch (error: any) {
      return controllerHandleError(error, res)
    }
  },
)

// ===============================================
// ========== 2. READ NOTIFICATIONS ==============
// ===============================================
export const readUserNotifications = asyncHandler(
  async (req: any, res: any) => {
    try {
      const { id } = req.user
      const { notificationId } = req.params

      const notification = await Notifications.findById(notificationId)

      if (!notification) {
        throw new Error("Notification not found")
      }

      if (!notification.user.equals(id)) {
        throw new Error("Notification does not belong to this account")
      }

      if (notification.isRead) {
        return successResponse(
          res,
          notification,
          "Notification is already marked as read",
        )
      }
      notification.isRead = true

      await notification.save()

      return successResponse(
        res,
        notification,
        "Notification read successfully",
      )
    } catch (error: any) {
      return controllerHandleError(error, res)
    }
  },
)

// ===============================================
// ========== 2. NOTIFICATIONS COUNT ==============
// ===============================================
export const getActiveNotificationCount = asyncHandler(
  async (req: any, res: any) => {
    try {
      const { id } = req.user

      const count = await Notifications.countDocuments({
        user: id,
        isRead: false,
      })

      return successResponse(
        res,
        { count },
        "Unread notification count fetched successfully",
      )
    } catch (error: any) {
      return controllerHandleError(error, res)
    }
  },
)
