import type { Types } from "mongoose";
import {
  Notifications,
  type INotification,
} from "../../Models/notifications/notificationSchema.js";
import {
  UserActionEnum,
  UserCategoryEnum,
  UserTypeEnum,
} from "../../Models/notifications/notification-enum.js";
import { Users } from "../../Models/userSchema.js";

export interface CreateNotificationParams {
  userId: string | Types.ObjectId;
  action?: UserActionEnum;
  recipientType?: UserTypeEnum;
  category?: UserCategoryEnum;
  message?: string;
  messageType?: string;
  metadata?: Record<string, any>;
  respectUserPreference?: boolean;
}

export async function createNotification({
  userId,
  action = UserActionEnum.GENERAL,
  recipientType = UserTypeEnum.USER,
  category = UserCategoryEnum.GENERAL,
  message,
  messageType,
  metadata = {},
  respectUserPreference = true,
}: CreateNotificationParams): Promise<INotification | null> {
  try {
    const user = await Users.findById(userId)
      .select("notifications.isOn")
      .lean();

    if (!user) {
      return null;
    }

    const notificationsEnabled = (user as any)?.notifications?.isOn;

    if (respectUserPreference && notificationsEnabled === false) {
      return null;
    }

    return await Notifications.create({
      user: userId,
      action,
      recipientType,
      category,
      message,
      messageType,
      metadata,
    });
  } catch (err) {
    console.error(
      "Notification Error:",
      err instanceof Error ? err.message : err
    );
    return null;
  }
}
