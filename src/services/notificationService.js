import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
// const BASE_URL = 'http://192.168.1.9:8002';

import { BASE_URL } from '@env';

/**
 * Notification Service
 * Handles all notification-related API calls to the backend
 */

const API_URL = `${BASE_URL}/api/notifications`;

/**
 * Get Authorization headers with JWT token
 * @returns {Promise<Object>} - Headers object with Authorization
 */
const getAuthHeaders = async () => {
  try {
    const token = await AsyncStorage.getItem('jwt_token');
    console.log(
      '🔐 [NotificationService] JWT Token:',
      token ? '✅ Present' : '❌ Missing',
    );
    return {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    };
  } catch (error) {
    console.error('❌ [NotificationService] Error getting auth token:', error);
    return { headers: { 'Content-Type': 'application/json' } };
  }
};

/**
 * Fetch all notifications for a specific agent
 * @param {string} agentCode - The agent code
 * @returns {Promise<Array>} - Array of notification objects
 */
export const getAgentNotifications = async agentCode => {
  try {
    console.log(
      '📡 [getAgentNotifications] Fetching for agentCode:',
      agentCode,
    );
    const config = await getAuthHeaders();
    const response = await axios.get(`${API_URL}/${agentCode}`, config);
    console.log('✅ [getAgentNotifications] Response status:', response.status);
    console.log(
      '✅ [getAgentNotifications] Full response data:',
      JSON.stringify(response.data, null, 2),
    );

    // Handle all possible response formats
    let notifications = [];
    if (Array.isArray(response.data)) {
      // Format 1: Direct array
      notifications = response.data;
      console.log('📋 [getAgentNotifications] Format: Direct array');
    } else if (Array.isArray(response.data?.notifications)) {
      // Format 2: Wrapped in .notifications (current API format)
      notifications = response.data.notifications;
      console.log(
        '📋 [getAgentNotifications] Format: Wrapped in .notifications',
      );
    } else if (Array.isArray(response.data?.data)) {
      // Format 3: Wrapped in .data
      notifications = response.data.data;
      console.log('📋 [getAgentNotifications] Format: Wrapped in .data');
    }

    console.log(
      '📋 [getAgentNotifications] Total notifications found:',
      notifications.length,
    );
    return notifications;
  } catch (error) {
    console.error('❌ [getAgentNotifications] Error:', error.message);
    console.error(
      '❌ [getAgentNotifications] Response data:',
      error.response?.data,
    );
    console.error(
      '❌ [getAgentNotifications] Status code:',
      error.response?.status,
    );
    throw error;
  }
};

/**
 * Mark a single notification as read
 * @param {string} notificationId - The notification ID
 * @returns {Promise<Object>} - Updated notification object
 */
export const markSingleNotificationAsRead = async (
  notificationId,
  agentCode,
) => {
  try {
    const config = await getAuthHeaders();

    const response = await axios.patch(
      `${API_URL}/${notificationId}/read`,
      {
        AgentCode: agentCode, // ✅ FIXED
      },
      config,
    );

    return response.data?.data;
  } catch (error) {
    console.error(
      '❌ [markSingleNotificationAsRead] Error:',
      error.response?.data || error.message,
    );
    throw error;
  }
};

/**
 * Mark multiple notifications as read (bulk operation)
 * @param {Array<string>} notificationIds - Array of notification IDs
 * @returns {Promise<Object>} - Operation result with counts
 */
export const markNotificationsAsRead = async (notificationIds, agentCode) => {
  try {
    const config = await getAuthHeaders();

    const response = await axios.patch(
      `${API_URL}/mark-read`,
      {
        ids: notificationIds,
        AgentCode: agentCode,
      },
      config,
    );

    return response.data?.data;
  } catch (error) {
    console.error(
      '❌ [markNotificationsAsRead] Error:',
      error.response?.data || error.message,
    );
    throw error;
  }
};

/**
 * Parse image URL with API prefix
 * @param {string|null} imagePath - Image path from API
 * @returns {string|null} - Full image URL with prefix
 */
export const getImageUrl = imagePath => {
  if (!imagePath) return null;
  // If it's already a full URL, return as-is
  if (imagePath.startsWith('http')) return imagePath;
  // Otherwise, prepend the image server URL
  return `http://localhost/images/${imagePath}`;
};

/**
 * Format notification timestamp
 * @param {string|Date} createdAt - Timestamp
 * @returns {string} - Formatted date string
 */
export const formatNotificationTime = createdAt => {
  try {
    return new Date(createdAt).toLocaleString();
  } catch {
    return 'Unknown date';
  }
};

/**
 * Check if notification is new (unread)
 * @param {Object} notification - Notification object
 * @returns {boolean}
 */
export const isNewNotification = notification => {
  return !notification.isRead;
};

/**
 * Sort notifications by creation date (newest first)
 * @param {Array} notifications - Array of notifications
 * @returns {Array} - Sorted array
 */
export const sortNotificationsByDate = notifications => {
  return [...notifications].sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
  );
};

/**
 * Filter unread notifications
 * @param {Array} notifications - Array of notifications
 * @returns {Array} - Filtered unread notifications
 */
export const getUnreadNotifications = notifications => {
  return notifications.filter(n => !(n.isReadByThisAgent ?? n.isRead ?? false));
};

/**
 * Filter read notifications
 * @param {Array} notifications - Array of notifications
 * @returns {Array} - Filtered read notifications
 */
export const getReadNotifications = notifications => {
  return notifications.filter(n => n.isReadByThisAgent ?? n.isRead ?? false);
};
