import express, { Request, Response, NextFunction } from "express"

import cors from "cors"
import dotenv from "dotenv"
import cookieParser from "cookie-parser"
import bodyParser from "body-parser"
import dns from "dns"
import path from "path"
import ejs from "ejs"

import connectDB from "./connection/mongoDb.js"

import authRouter from "./routes/authRoute.js"
import uploadRouter from "./routes/uploadRoute.js"
import attendanceRoute from "./routes/attendanceRoute.js"
import settingsRoute from "./routes/settingsRoute.js"
import branchRoute from "./routes/branchRoute.js"
import userRouter from "./routes/userRouter.js"
import jobCardCreationRoute from "./routes/jobCardCreationRoute.js"
import serviceRequestRoute from "./routes/serviceRequestRoute.js"
import partsRoute from "./routes/partsRoute.js"
import notificationRoute from "./routes/notificationRoute.js"

import { controllerHandleError } from "./errors/controllerErrorHandler.js"
import { activateAccount } from "./Controllers/authController.js"

// =====================================================
// ================= ENV CONFIG ========================
// =====================================================

dotenv.config()

// =====================================================
// ================= APP CONFIG ========================
// =====================================================

const app = express()

const PORT = process.env.PORT || 8000

// =====================================================
// ================= MIDDLEWARES =======================
// =====================================================

app.use(cookieParser())

// ==== origins setups ======
// app.use(
//   cors({
//     origin: true,
//     credentials: true,
//   }),
// );
const baseOrigins = ["http://localhost:3000", "http://localhost:3001"]

// Parse env origins (if any)
const extraOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(",")
      .map((o) => o.trim())
      .filter(Boolean)
  : []

// Merge base + extra (no duplicates)
const allowedOrigins = Array.from(new Set([...baseOrigins, ...extraOrigins]))
// console.log(allowedOrigins.co,'extraOrigins');

app.use(
  cors({
    origin: (origin, callback) => {
      // console.log("Allowed origins:", allowedOrigins);
      // console.log("🔥 Incoming CORS request from:", origin);
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true)
      } else {
        console.log("❌ Blocked Origin:", origin)
        callback(new Error("Not allowed by CORS"))
      }
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    // allowedHeaders: "*",
    allowedHeaders: ["Content-Type", "Authorization", "x-api-key", "x-domain"],

    credentials: true,
  }),
)

app.use(
  express.urlencoded({
    extended: true,
  }),
)

app.use(express.json())

app.use(bodyParser.json())

// =====================================================
// ================= STATIC FILES ======================
// =====================================================

app.use("/public", express.static(path.join(process.cwd(), "public")))

// =====================================================
// ================= EJS CONFIG ========================
// =====================================================

app.set("view engine", "ejs")

app.set("views", path.join(process.cwd(), "views"))

// =====================================================
// ================= INTERNET CHECK ====================
// =====================================================

const checkInternet = (req: Request, res: Response, next: NextFunction) => {
  dns.lookup("google.com", (err) => {
    if (err && err.code === "ENOTFOUND") {
      return res.status(503).json({
        success: false,
        message: "No internet connection",
      })
    }

    next()
  })
}

// app.use(checkInternet);

// =====================================================
// ================= ROUTES ============================
// =====================================================

app.get("/", (req, res) => {
  console.log("API HIT")

  res.json({
    success: true,
    message: "Server working",
  })
})
// =====================================================
// ============ PUBLIC ACTIVATE PAGE ===================
// =====================================================

// app.get(
//   "/activate-account/:token",
//   activateAccount
// );
// =====================================================
// ============= ACTIVATION SUCCESS PAGE ===============
// =====================================================

// app.get("/activation-success", (req, res) => {
//   const name = req.query.name || "User";

//   return res.render("activation-success", {
//     name,
//     loginUrl: process.env.FRONTEND_URL,
//   });
// });

app.get("/activate-account/:token", (req: Request, res: Response) => {
  const { token } = req.params

  return res.render("activation-page", {
    token,
    loginUrl: process.env.FRONTEND_URL,
  })
})

app.use("/api/auth", authRouter)

app.use("/api/notifications", notificationRoute)

app.use("/api/auth/attendance", attendanceRoute)

app.use("/api/settings", settingsRoute)

app.use("/api/branch", branchRoute)

app.use("/api/upload", uploadRouter)

app.use("/api/users", userRouter)

app.use("/api/parts", partsRoute)

app.use("/api/job-cards", jobCardCreationRoute)

app.use("/api/service-requests", serviceRequestRoute)
// userRouter
// =====================================================
// ================= ERROR HANDLER =====================
// =====================================================

// app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
//   controllerHandleError(err, res);
// });
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  console.log("ERROR MIDDLEWARE:", err)

  controllerHandleError(err, res)
})

// =====================================================
// ================= SERVER START ======================
// =====================================================

const server = app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`)
})

// =====================================================
// ================= UNHANDLED ERRORS ==================
// =====================================================

process.on("unhandledRejection", (error: any) => {
  console.log(`Error: ${error.message}`)

  server.close(() => {
    process.exit(1)
  })
})

// =====================================================
// ================= DATABASE ==========================
// =====================================================

connectDB()
