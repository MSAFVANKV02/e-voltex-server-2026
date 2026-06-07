import mongoose from "mongoose";
import Branch from "../Models/branchSchema.js";
import User, {
  UserRole,
} from "../Models/userSchema.js";

import {
  asyncHandler,
  successResponse,
} from "../utils/asyncHandler.js";

// =====================================================
// ================= CREATE BRANCH =====================
// =====================================================

export const createBranch =
  asyncHandler(
    async (
      req: any,
      res: any
    ) => {
      const {
        branchName,
        managerId,
        address,
        locationEnabled,
        attendanceRadius,
        latitude,
        longitude,
      } = req.body ?? {};

      // =====================================================
      // ================= VALIDATION ========================
      // =====================================================

      const requiredFields =
        {
          branchName,
        };

      const missingFields =
        Object.entries(
          requiredFields
        )
          .filter(
            ([_, value]) =>
              !value
                ?.toString()
                .trim()
          )
          .map(([key]) => key);

      if (
        missingFields.length > 0
      ) {
        return res.status(400).json({
          success: false,
          message: `${missingFields.join(
            ", "
          )} required`,
        });
      }

      // =====================================================
      // ============ BRANCH NAME EXISTS ====================
      // =====================================================

      const existingBranch =
        await Branch.findOne({
          branchName: {
            $regex: new RegExp(
              `^${branchName.trim()}$`,
              "i"
            ),
          },
        });

      if (
        existingBranch
      ) {
        throw new Error(
          "Branch already exists"
        );
      }

      // =====================================================
      // ============== MANAGER VALIDATION ==================
      // =====================================================

      if (
        managerId
      ) {
        if (
          !mongoose.Types.ObjectId.isValid(
            managerId
          )
        ) {
          throw new Error(
            "Invalid manager id"
          );
        }

        const manager =
          await User.findById(
            managerId
          );

        if (
          !manager
        ) {
          throw new Error(
            "Manager not found"
          );
        }

        if (
          manager.role !==
          UserRole.BRANCH_MANAGER
        ) {
          throw new Error(
            "Selected user is not a branch manager"
          );
        }
      }

      // =====================================================
      // ============== LOCATION VALIDATION ==================
      // =====================================================

      if (
        locationEnabled &&
        (
          latitude ===
            undefined ||
          longitude ===
            undefined
        )
      ) {
        throw new Error(
          "Latitude and longitude required"
        );
      }

      // =====================================================
      // ================= CREATE BRANCH ====================
      // =====================================================

      const branch =
        await Branch.create(
          {
            branchName:
              branchName.trim(),

            managerId:
              managerId ||
              null,

            address:
              address?.trim() ||
              "",

            locationEnabled:
              locationEnabled ??
              true,

            attendanceRadius:
              attendanceRadius ||
              100,

            location: {
              latitude:
                Number(
                  latitude
                ) || 0,

              longitude:
                Number(
                  longitude
                ) || 0,
            },
          }
        );

      return successResponse(
        res,
        branch,
        "Branch created successfully"
      );
    }
  );


  // =====================================================
// ================= UPDATE BRANCH =====================
// =====================================================

export const updateBranch =
  asyncHandler(
    async (
      req: any,
      res: any
    ) => {
      const {
        branchId,
      } = req.params;

      const {
        branchName,
        managerId,
        address,
        locationEnabled,
        attendanceRadius,
        latitude,
        longitude,
      } = req.body ?? {};

      // =====================================================
      // ================= VALIDATION ========================
      // =====================================================

      if (
        !mongoose.Types.ObjectId.isValid(
          branchId
        )
      ) {
        throw new Error(
          "Invalid branch id"
        );
      }

      const branch =
        await Branch.findById(
          branchId
        );

      if (
        !branch
      ) {
        throw new Error(
          "Branch not found"
        );
      }

      // =====================================================
      // ============ DUPLICATE NAME CHECK ==================
      // =====================================================

      if (
        branchName
      ) {
        const existingBranch =
          await Branch.findOne(
            {
              _id: {
                $ne:
                  branchId,
              },

              branchName:
                {
                  $regex:
                    new RegExp(
                      `^${branchName.trim()}$`,
                      "i"
                    ),
                },
            }
          );

        if (
          existingBranch
        ) {
          throw new Error(
            "Branch name already exists"
          );
        }

        branch.branchName =
          branchName.trim();
      }

      // =====================================================
      // ============== MANAGER VALIDATION ==================
      // =====================================================

      if (
        managerId
      ) {
        if (
          !mongoose.Types.ObjectId.isValid(
            managerId
          )
        ) {
          throw new Error(
            "Invalid manager id"
          );
        }

        const manager =
          await User.findById(
            managerId
          );

        if (
          !manager
        ) {
          throw new Error(
            "Manager not found"
          );
        }

        if (
          manager.role !==
          UserRole.BRANCH_MANAGER
        ) {
          throw new Error(
            "Selected user is not branch manager"
          );
        }

        branch.managerId =
          managerId;
      }

      // =====================================================
      // ================= UPDATE FIELDS ====================
      // =====================================================

      if (
        address !==
        undefined
      ) {
        branch.address =
          address;
      }

      if (
        locationEnabled !==
        undefined
      ) {
        branch.locationEnabled =
          locationEnabled;
      }

      if (
        attendanceRadius
      ) {
        branch.attendanceRadius =
          Number(
            attendanceRadius
          );
      }

      if (
        latitude !==
          undefined &&
        longitude !==
          undefined
      ) {
        branch.location =
          {
            latitude:
              Number(
                latitude
              ),

            longitude:
              Number(
                longitude
              ),
          };
      }

      await branch.save();

      return successResponse(
        res,
        branch,
        "Branch updated successfully"
      );
    }
  );