import { Notification } from '../models/Notification.model.js';
import { ApiResponse } from '../utils/apiResponse.js';

export const getNotifications = async (req, res) => {
  try {
    const { companyId, id: userId, employeeId, roleSlug } = req.user;

    const query = {
      companyId,
      $or: [
        { userId },
        { employeeId },
        { targetAudience: 'ALL_EMPLOYEES' },
        { targetRole: roleSlug },
      ],
    };

    const notifications = await Notification.find(query).sort({ createdAt: -1 }).limit(50);
    const unreadCount = await Notification.countDocuments({ ...query, isRead: false });

    return ApiResponse.success(res, 'Notifications fetched successfully', {
      notifications,
      unreadCount,
    });
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

export const getUnreadNotifications = async (req, res) => {
  try {
    const { companyId, id: userId, employeeId, roleSlug } = req.user;

    const query = {
      companyId,
      isRead: false,
      $or: [
        { userId },
        { employeeId },
        { targetAudience: 'ALL_EMPLOYEES' },
        { targetRole: roleSlug },
      ],
    };

    const notifications = await Notification.find(query).sort({ createdAt: -1 });

    return ApiResponse.success(res, 'Unread notifications fetched successfully', {
      notifications,
      count: notifications.length,
    });
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

export const markNotificationAsRead = async (req, res) => {
  try {
    const { companyId } = req.user;
    const notification = await Notification.findOne({ _id: req.params.id, companyId });

    if (!notification) {
      return ApiResponse.error(res, 'Notification not found', [], 404);
    }

    notification.isRead = true;
    notification.readAt = new Date();
    await notification.save();

    return ApiResponse.success(res, 'Notification marked as read', notification);
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

export const markAllNotificationsAsRead = async (req, res) => {
  try {
    const { companyId, id: userId, employeeId, roleSlug } = req.user;

    const query = {
      companyId,
      isRead: false,
      $or: [
        { userId },
        { employeeId },
        { targetAudience: 'ALL_EMPLOYEES' },
        { targetRole: roleSlug },
      ],
    };

    const result = await Notification.updateMany(query, {
      $set: { isRead: true, readAt: new Date() },
    });

    return ApiResponse.success(res, 'All notifications marked as read', {
      modifiedCount: result.modifiedCount,
    });
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

