import mongoose, { Document, Model, Schema } from "mongoose";
import {
  notificationMessageByAction,
  UserActionEnum,
  UserCategoryEnum,
  UserTypeEnum,
} from "./notification-enum.js";

export interface INotification extends Document {
  user: mongoose.Types.ObjectId;
  action: UserActionEnum;
  recipientType: UserTypeEnum;
  isRead: boolean;
  category: UserCategoryEnum;
  metadata: Record<string, any>;
  message?: string;
  messageType: string;
  createdAt: Date;
  updatedAt: Date;
}

const NotificationsSchema = new Schema<INotification>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    action: {
      type: String,
      enum: Object.values(UserActionEnum),
      default: UserActionEnum.GENERAL,
    },

    recipientType: {
      type: String,
      enum: Object.values(UserTypeEnum),
      default: UserTypeEnum.USER,
    },

    isRead: {
      type: Boolean,
      default: false,
    },

    category: {
      type: String,
      enum: Object.values(UserCategoryEnum),
      default: UserCategoryEnum.GENERAL,
    },

    metadata: {
      type: Schema.Types.Mixed,
      default: () => ({}),
    },

    message: {
      type: String,
    },

    messageType: {
      type: String,
      default: function (this: INotification): string {
        return (
          notificationMessageByAction[this.action] ?? "User action recorded"
        );
      },
    },
  },
  {
    timestamps: true,
  }
);

NotificationsSchema.index({ user: 1, isRead: 1, createdAt: -1 });
NotificationsSchema.index({ recipientType: 1, isRead: 1, createdAt: -1 });

const Notifications: Model<INotification> =
  (mongoose.models.Notifications as Model<INotification>) ||
  mongoose.model<INotification>("Notifications", NotificationsSchema);

export { Notifications };
export default Notifications;
