import express from "express";
import { getAllUsersForAdmin } from "../Controllers/Users/usersController.js";
import { verifyToken } from "../middlewares/authMiddleWare.js";

const router = express.Router();

router.get("/all", verifyToken, getAllUsersForAdmin);

export default router;
