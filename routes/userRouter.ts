import express from "express"
import {
  getAllUsersForAdmin,
  getUsersByIdController,
  updateUserController,
} from "../Controllers/Users/usersController.js"
import { adminMiddleware, verifyToken } from "../middlewares/authMiddleWare.js"
import { uploadByCategory } from "../middlewares/multerUpload.js"

const router = express.Router()

router.get("/all", verifyToken, getAllUsersForAdmin)
router.get("/:userId", verifyToken, getUsersByIdController)
router.put(
  "/update/:userId",
  verifyToken,
  uploadByCategory("profileImage"),
  updateUserController,
)
export default router
