const Notification = require('../models/Notification');

/**
 * Send notification to specific agent(s)
 * POST /send
 */
const sendNotification = async (req, res) => {
  try {
    const { AgentCode, title, message, image } = req.body;

    // Validate required fields
    if (!AgentCode || !Array.isArray(AgentCode) || AgentCode.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'AgentCode array is required and must not be empty',
      });
    }

    if (!title || typeof title !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'title is required and must be a string',
      });
    }

    if (!message || typeof message !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'message is required and must be a string',
      });
    }

    // Create notification document
    const notification = new Notification({
      AgentCode,
      title,
      message,
      image: image || null,
      isRead: false,
    });

    const savedNotification = await notification.save();

    // Emit Socket.IO event to agent rooms
    const io = req.app.get('io');
    if (io) {
      AgentCode.forEach(code => {
        io.to(`agent_${code}`).emit('new-notification', {
          id: savedNotification._id,
          AgentCode: savedNotification.AgentCode,
          title: savedNotification.title,
          message: savedNotification.message,
          image: savedNotification.image
            ? `http://localhost/images/${savedNotification.image}`
            : null,
          isRead: savedNotification.isRead,
          createdAt: savedNotification.createdAt,
        });
      });
    }

    return res.status(201).json({
      success: true,
      message: 'Notification sent successfully',
      data: {
        id: savedNotification._id,
        AgentCode: savedNotification.AgentCode,
        title: savedNotification.title,
        message: savedNotification.message,
        image: savedNotification.image
          ? `http://localhost/images/${savedNotification.image}`
          : null,
        isRead: savedNotification.isRead,
        createdAt: savedNotification.createdAt,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Error sending notification',
      error: error.message,
    });
  }
};

/**
 * Get all notifications for a specific agent
 * GET /:AgentCode
 */
const getAgentNotifications = async (req, res) => {
  try {
    const { AgentCode } = req.params;

    if (!AgentCode || typeof AgentCode !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'AgentCode is required',
      });
    }

    // Find notifications where AgentCode array contains the requested code
    const notifications = await Notification.find({
      AgentCode: { $in: [AgentCode] },
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      message: 'Notifications retrieved successfully',
      data: notifications.map(notif => ({
        id: notif._id,
        AgentCode: notif.AgentCode,
        title: notif.title,
        message: notif.message,
        image: notif.image ? `http://localhost/images/${notif.image}` : null,
        isRead: notif.isRead,
        createdAt: notif.createdAt,
        updatedAt: notif.updatedAt,
      })),
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Error fetching notifications',
      error: error.message,
    });
  }
};

/**
 * Mark a single notification as read
 * PATCH /:notificationId/read
 */
const markSingleNotificationAsRead = async (req, res) => {
  try {
    const { notificationId } = req.params;

    if (!notificationId) {
      return res.status(400).json({
        success: false,
        message: 'notificationId is required',
      });
    }

    // Validate MongoDB ObjectId format
    if (!notificationId.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid notificationId format',
      });
    }

    const notification = await Notification.findByIdAndUpdate(
      notificationId,
      { isRead: true },
      { new: true },
    );

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Notification marked as read',
      data: {
        id: notification._id,
        AgentCode: notification.AgentCode,
        title: notification.title,
        message: notification.message,
        image: notification.image
          ? `http://localhost/images/${notification.image}`
          : null,
        isRead: notification.isRead,
        createdAt: notification.createdAt,
        updatedAt: notification.updatedAt,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Error marking notification as read',
      error: error.message,
    });
  }
};

/**
 * Mark multiple notifications as read (bulk operation)
 * PATCH /mark-read
 */
const markNotificationsAsRead = async (req, res) => {
  try {
    const { ids } = req.body;

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'ids array is required and must not be empty',
      });
    }

    // Validate all IDs are proper ObjectId format
    const validIds = ids.every(id => id.match(/^[0-9a-fA-F]{24}$/));
    if (!validIds) {
      return res.status(400).json({
        success: false,
        message: 'One or more notification IDs have invalid format',
      });
    }

    const result = await Notification.updateMany(
      { _id: { $in: ids } },
      { isRead: true },
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'No notifications found with the provided IDs',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Notifications marked as read successfully',
      data: {
        matchedCount: result.matchedCount,
        modifiedCount: result.modifiedCount,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Error marking notifications as read',
      error: error.message,
    });
  }
};

module.exports = {
  sendNotification,
  getAgentNotifications,
  markSingleNotificationAsRead,
  markNotificationsAsRead,
};
