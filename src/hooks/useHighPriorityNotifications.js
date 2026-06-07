/**
 * useHighPriorityNotifications Hook
 *
 * Manages high-priority notifications across the app
 * Features:
 * - Queue management for multiple HIGH priority notifications
 * - Automatic display and auto-dismiss after all shown
 * - Global access to HIGH priority notification state
 */

import { useContext } from 'react';
import { NotificationContext } from '../components/GlobalNotificationListener';

export const useHighPriorityNotifications = () => {
  const context = useContext(NotificationContext);

  if (!context) {
    console.warn(
      '⚠️  useHighPriorityNotifications: NotificationContext not found. Make sure GlobalNotificationListener is wrapping your app.',
    );
    return {
      highPriorityNotifications: [],
      clearHighPriorityNotifications: () => {},
    };
  }

  return {
    highPriorityNotifications: context.highPriorityNotifications || [],
    clearHighPriorityNotifications: () => {
      context.setHighPriorityNotifications([]);
    },
  };
};

export default useHighPriorityNotifications;
