import express from "express"
import {
  getActiveNotificationCount,
  getAuthorizedUserNotifications,
  readUserNotifications,
} from "../Controllers/notifications/notificationsController.js"
import { verifyToken } from "../middlewares/authMiddleWare.js"

const router = express.Router()

router.get("/all", verifyToken, getAuthorizedUserNotifications)

router.put("/read/:notificationId", verifyToken, readUserNotifications)

router.get("/count", verifyToken, getActiveNotificationCount)

export default router
