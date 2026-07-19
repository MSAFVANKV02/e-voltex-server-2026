import express from "express"
import { verifyToken } from "../middlewares/authMiddleWare.js"
import {
  getServiceRequestById,
  listServiceRequests,
} from "../Controllers/job-card/jobCardController.js"

const router = express.Router()

router.use(verifyToken)

router.get("/", listServiceRequests)
router.get("/:jobCardId", getServiceRequestById)

export default router
