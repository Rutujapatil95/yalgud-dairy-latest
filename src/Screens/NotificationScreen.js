import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  SafeAreaView,
  StyleSheet,
  FlatList,
  Animated,
  TouchableOpacity,
  Platform,
  Image,
  Modal,
  ActivityIndicator,
  Alert,
  AppState,
} from 'react-native';

import AsyncStorage from '@react-native-async-storage/async-storage';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import ImageViewer from 'react-native-image-zoom-viewer';
import io from 'socket.io-client';
import CameraRoll from '@react-native-camera-roll/camera-roll';

import {
  getAgentNotifications,
  markSingleNotificationAsRead,
  markNotificationsAsRead,
  getImageUrl,
  formatNotificationTime,
  getUnreadNotifications,
  getReadNotifications,
  sortNotificationsByDate,
} from '../services/notificationService';
import { initializeSocket, disconnectSocket } from '../services/socketService';

import { BASE_URL } from '@env';

export default function NotificationScreen() {
  const navigation = useNavigation();

  const [agentCode, setAgentCode] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [activeTab, setActiveTab] = useState('NEW');
  const [viewerVisible, setViewerVisible] = useState(false);
  const [viewerImage, setViewerImage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // ✅ HIGH-PRIORITY NOTIFICATION STATES
  const [highPriorityNotif, setHighPriorityNotif] = useState(null);
  const [countdownVisible, setCountdownVisible] = useState(false);
  const [countdownTimer, setCountdownTimer] = useState(0);

  const slideAnim = useRef(new Animated.Value(-120)).current;
  const socketRef = useRef(null);
  const countdownIntervalRef = useRef(null);

  /* ================= LOAD AGENT CODE ================= */
  useEffect(() => {
    const loadAgentCode = async () => {
      try {
        const code = await AsyncStorage.getItem('saved_agent_code');
        if (code) setAgentCode(code);
      } catch (error) {
        console.error('Error loading agent code:', error);
      }
    };
    loadAgentCode();
  }, []);

  /* ================= FETCH NOTIFICATIONS ================= */
  const fetchNotifications = async () => {
    if (!agentCode) {
      console.log('⚠️  [NotificationScreen] No agentCode available');
      return;
    }
    try {
      console.log(
        '🔄 [NotificationScreen] Fetching notifications for agentCode:',
        agentCode,
      );
      setLoading(true);
      const notificationsList = await getAgentNotifications(agentCode);
      console.log(
        '✅ [NotificationScreen] Fetched notifications:',
        notificationsList.length,
        'items',
      );
      console.log(
        '📋 [NotificationScreen] Notifications data:',
        JSON.stringify(notificationsList, null, 2),
      );
      const sortedNotifications = sortNotificationsByDate(notificationsList);
      console.log(
        '🔀 [NotificationScreen] Sorted notifications:',
        sortedNotifications.length,
        'items',
      );
      setNotifications(sortedNotifications);
      console.log('💾 [NotificationScreen] State updated with notifications');
    } catch (error) {
      console.error(
        '❌ [NotificationScreen] Error fetching notifications:',
        error.message,
      );
      Alert.alert('Error', 'Failed to fetch notifications');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (agentCode) {
      fetchNotifications();
    }
  }, [agentCode]);

  /* ================= SOCKET.IO SETUP ================= */
  useEffect(() => {
    if (!agentCode) {
      console.log('⚠️  [Socket] No agentCode, skipping Socket setup');
      return;
    }

    console.log('🔌 [Socket] Initializing Socket.IO for agentCode:', agentCode);

    // Initialize a direct socket connection for emitting events
    socketRef.current = io(BASE_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 10000,
      reconnectionAttempts: Infinity, // ✅ Keep trying forever
      autoConnect: true,
      forceNew: false,
      rejectUnauthorized: false, // ✅ Accept self-signed certs
    });

    socketRef.current.on('connect', () => {
      console.log('🔌 [Socket] Connected to server');
      socketRef.current.emit('join-agent', String(agentCode));
    });

    // ✅ ADD ERROR HANDLERS
    socketRef.current.on('connect_error', error => {
      console.error('❌ [Socket] Connection error:', error);
    });

    socketRef.current.on('disconnect', reason => {
      console.log('❌ [Socket] Disconnected. Reason:', reason);
      // Socket will auto-reconnect due to reconnection: true
      if (reason === 'io server disconnect') {
        console.log(
          '🔌 [Socket] Server disconnected, attempting to reconnect...',
        );
        if (socketRef.current) {
          setTimeout(() => {
            socketRef.current?.connect();
          }, 1000);
        }
      }
    });

    const handleNewNotification = notification => {
      console.log('🔔 [Socket] New notification received:', notification);
      // ✅ Use isReadByThisAgent if available (new backend), fallback to isRead (legacy)
      const normalized = {
        ...notification,
        isReadByThisAgent:
          notification.isReadByThisAgent ?? notification.isRead ?? false,
      };
      console.log('📨 [Socket] Normalized notification:', normalized);
      setNotifications(prev => {
        console.log(
          '📊 [Socket] Adding to notifications. Previous count:',
          prev.length,
        );
        return [normalized, ...prev];
      });
      console.log('🔊 [Socket] Showing toast notification');
      showToast();
    };

    socketRef.current.on('new-notification', handleNewNotification);

    const handleHighPriorityNotification = notification => {
      console.log(
        '🚨 [Socket] HIGH PRIORITY notification received:',
        JSON.stringify(notification, null, 2),
      );

      console.log('🖼️ Image Fields:', {
        image: notification?.image,
        imageUrl: notification?.imageUrl,
        image_path: notification?.image_path,
      });

      // Save notification
      setHighPriorityNotif(notification);

      // Show popup
      setCountdownVisible(true);

      // Start from 20 seconds
      setCountdownTimer(20);

      // Clear old timer
      if (countdownIntervalRef.current) {
        clearInterval(countdownIntervalRef.current);
      }

      // Countdown
      countdownIntervalRef.current = setInterval(() => {
        setCountdownTimer(prev => {
          if (prev <= 1) {
            clearInterval(countdownIntervalRef.current);

            console.log('✅ Countdown finished. Close button enabled.');

            return 0;
          }

          return prev - 1;
        });
      }, 1000);

      // Add notification to list immediately
      setNotifications(prev => [
        {
          ...notification,
          isReadByThisAgent: false,
        },
        ...prev,
      ]);
    };

    socketRef.current.on(
      'high-priority-notification',
      handleHighPriorityNotification,
    );

    // ✅ HANDLE APP STATE CHANGES (BACKGROUND/FOREGROUND)
    const appStateSubscription = AppState.addEventListener(
      'change',
      handleAppStateChange,
    );

    return () => {
      console.log('🔌 [Socket] Disconnecting socket');
      appStateSubscription?.remove?.();
      if (countdownIntervalRef.current) {
        clearInterval(countdownIntervalRef.current);
      }
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, [agentCode]);

  /* ================= APP STATE LISTENER (BACKGROUND/FOREGROUND) ================= */
  const handleAppStateChange = state => {
    console.log('📱 [AppState] App state changed to:', state);

    if (state === 'active' && agentCode && socketRef.current) {
      console.log(
        '📱 [AppState] App is in foreground, ensuring socket is connected',
      );
      if (!socketRef.current.connected) {
        console.log('🔌 [AppState] Reconnecting socket...');
        socketRef.current.connect();
        socketRef.current.emit('join-agent', String(agentCode));
      }
    } else if (state === 'background' || state === 'inactive') {
      console.log(
        '📱 [AppState] App is in background, socket will attempt to maintain connection',
      );
      // Socket will stay open due to reconnection: true setting
    }
  };

  /* ================= MARK ALL READ ON SCREEN EXIT ================= */
  useEffect(() => {
    const unsub = navigation.addListener('beforeRemove', () => {
      markAllUnreadAsRead();
    });
    return unsub;
  }, [navigation, notifications]);

  const markAllUnreadAsRead = async () => {
    const unreadNotifications = getUnreadNotifications(notifications);
    const unreadIds = unreadNotifications.map(n => String(n._id));

    if (unreadIds.length === 0) {
      console.log('✅ [markAllUnreadAsRead] No unread notifications to mark');
      return;
    }

    console.log(
      '🔄 [markAllUnreadAsRead] Marking',
      unreadIds.length,
      'unread notifications as read',
    );

    try {
      // ✅ Pass agentCode so backend tracks per-agent read status
      await markNotificationsAsRead(unreadIds, agentCode);
      console.log('✅ [markAllUnreadAsRead] Backend marked all as read');
      setNotifications(prev =>
        prev.map(n =>
          unreadIds.includes(String(n._id))
            ? { ...n, isReadByThisAgent: true }
            : n,
        ),
      );

      // Emit socket event to notify home screen that all unread are now read
      if (socketRef.current && socketRef.current.connected) {
        console.log(
          '📡 [markAllUnreadAsRead] Emitting all-notifications-read event',
        );
        socketRef.current.emit('all-notifications-read', {
          agentCode,
          unreadIds,
        });
      } else {
        console.log(
          '⚠️ [markAllUnreadAsRead] Socket not connected, trying to emit anyway',
        );
        try {
          socketRef.current?.emit('all-notifications-read', {
            agentCode,
            unreadIds,
          });
        } catch (e) {
          console.log(
            '⚠️ [markAllUnreadAsRead] Failed to emit event:',
            e.message,
          );
        }
      }
    } catch (error) {
      console.error(
        '❌ [markAllUnreadAsRead] Error marking all as read:',
        error,
      );
    }
  };
  const downloadImage = async () => {
    try {
      if (!viewerImage) {
        Alert.alert('Error', 'Image not found');
        return;
      }

      const permission = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
      );

      if (permission !== PermissionsAndroid.RESULTS.GRANTED) {
        Alert.alert('Permission denied');
        return;
      }

      const fileName = `notification_${Date.now()}.jpg`;
      const path = `${RNFS.DownloadDirectoryPath}/${fileName}`;

      const result = await RNFS.downloadFile({
        fromUrl: viewerImage,
        toFile: path,
      }).promise;

      if (result.statusCode === 200) {
        await CameraRoll.save(path, { type: 'photo' });
        Alert.alert('Success', 'Image saved to gallery');
      }
    } catch (error) {
      console.log('DOWNLOAD ERROR:', error);
      Alert.alert('Error', 'Failed to save image');
    }
  };

  /* ================= MARK SINGLE AS READ ================= */
  const markAsRead = async notificationId => {
    console.log('🔍 [markAsRead] Current state before update:');
    console.log('   Total notifications:', notifications.length);
    console.log(
      '   Unread count:',
      getUnreadNotifications(notifications).length,
    );
    console.log('   Read count:', getReadNotifications(notifications).length);

    // Optimistically update UI
    setNotifications(prev => {
      const updated = prev.map(n =>
        String(n._id) === String(notificationId)
          ? { ...n, isReadByThisAgent: true }
          : n,
      );
      console.log('✅ [markAsRead] State updated with isReadByThisAgent: true');
      console.log('   Total notifications after update:', updated.length);
      console.log(
        '   Unread count after update:',
        updated.filter(n => !n.isReadByThisAgent).length,
      );
      console.log(
        '   Read count after update:',
        updated.filter(n => n.isReadByThisAgent).length,
      );
      return updated;
    });

    try {
      console.log(
        '📡 [markAsRead] Calling backend to mark as read:',
        notificationId,
      );
      // ✅ Pass agentCode so backend tracks per-agent read status
      await markSingleNotificationAsRead(notificationId, agentCode);
      console.log('✅ [markAsRead] Backend confirmed read status');

      // Emit socket event to notify home screen and other listeners
      if (socketRef.current) {
        console.log(
          '[markAsRead] Socket status - connected:',
          socketRef.current.connected,
        );
        if (socketRef.current.connected) {
          console.log('📡 [markAsRead] Emitting notification-read event');
          socketRef.current.emit('notification-read', {
            notificationId,
            agentCode,
          });
        } else {
          console.log(
            '⚠️ [markAsRead] Socket not connected, event not emitted',
          );
          // Attempt to emit anyway
          try {
            socketRef.current.emit('notification-read', {
              notificationId,
              agentCode,
            });
          } catch (e) {
            console.log(
              '⚠️ [markAsRead] Failed to emit notification-read event:',
              e.message,
            );
          }
        }
      } else {
        console.log('⚠️ [markAsRead] No socket reference available');
      }
    } catch (error) {
      console.error('❌ [markAsRead] Backend error:', error.message);
      // Revert optimistic update on error
      setNotifications(prev =>
        prev.map(n =>
          String(n._id) === String(notificationId)
            ? { ...n, isReadByThisAgent: false }
            : n,
        ),
      );
      console.log('⚠️  [markAsRead] Reverted isReadByThisAgent due to error');
    }
  };

  /* ================= DISMISS HIGH-PRIORITY NOTIFICATION ================= */
  const dismissHighPriorityNotification = () => {
    console.log('❌ [dismissHighPriority] Closing high-priority notification');
    if (countdownIntervalRef.current) {
      clearInterval(countdownIntervalRef.current);
    }
    setCountdownVisible(false);
    setHighPriorityNotif(null);
    setCountdownTimer(0);
  };

  /* ================= TOAST ANIMATION ================= */
  const showToast = () => {
    Animated.spring(slideAnim, {
      toValue: 50,
      useNativeDriver: true,
      damping: 14,
    }).start();

    setTimeout(() => {
      Animated.timing(slideAnim, {
        toValue: -120,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }, 3000);
  };

  /* ================= IMAGE VIEWER ================= */
  const openImage = (url, id) => {
    console.log('🖼️  [openImage] Opening image for notification:', id);
    markAsRead(id);
    setViewerImage(url);
    setViewerVisible(true);
    console.log('✅ [openImage] Viewer opened');
  };

  const closeViewer = () => {
    setViewerVisible(false);
    setViewerImage(null);
  };

  /* ================= PULL TO REFRESH ================= */
  const onRefresh = async () => {
    setRefreshing(true);
    await fetchNotifications();
  };

  /* ================= FILTER NOTIFICATIONS ================= */
  const unreadNotifications = sortNotificationsByDate(
    getUnreadNotifications(notifications),
  );
  const readNotifications = sortNotificationsByDate(
    getReadNotifications(notifications),
  );

  console.log(
    '📊 [Render] NEW tab will show:',
    unreadNotifications.length,
    'unread notifications (isReadByThisAgent = false)',
  );
  console.log(
    '📊 [Render] SEEN tab will show:',
    readNotifications.length,
    'read notifications (isReadByThisAgent = true)',
  );
  console.log(
    '📊 [Render] Total notifications in state:',
    notifications.length,
  );

  /* ================= RENDER NOTIFICATION ITEM ================= */
  const renderItem = ({ item }) => {
    const imageUrl = getImageUrl(
      item.image || item.imageUrl || item.image_path,
    );
    // ✅ Use isReadByThisAgent if available (new backend), fallback to isRead (legacy)
    const isRead = item.isReadByThisAgent ?? item.isRead ?? false;
    // ✅ Get priority (HIGH or LOW)
    const isHighPriority = item.priority === 'HIGH';
    const formattedTime = formatNotificationTime(item.createdAt);

    return (
      <TouchableOpacity
        activeOpacity={0.8}
        disabled={isHighPriority} // ✅ Disable interactions for HIGH priority in list
        onPress={() => {
          console.log(
            '👆 [Notification Clicked] ID:',
            item._id,
            'hasImage:',
            !!imageUrl,
            'isRead:',
            isRead,
            'Priority:',
            item.priority,
          );
          if (imageUrl) {
            console.log('   → Opening image');
            openImage(imageUrl, item._id);
          } else {
            console.log('   → No image, just marking as read');
            markAsRead(item._id);
          }
        }}
      >
        <View
          style={[
            styles.card,
            {
              borderLeftColor: isHighPriority
                ? '#dc2626' // ✅ Red for HIGH priority
                : isRead
                ? '#cbd5e1'
                : '#2563eb',
              backgroundColor: isHighPriority ? '#fef2f2' : '#fff', // ✅ Light red background for HIGH
              borderLeftWidth: isHighPriority ? 6 : 5, // ✅ Thicker border for HIGH
            },
          ]}
        >
          <View style={{ flexDirection: 'row' }}>
            {imageUrl && (
              <Image source={{ uri: imageUrl }} style={styles.image} />
            )}

            <View style={{ flex: 1 }}>
              <View style={styles.cardHeader}>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.title,
                      isRead && { color: '#64748b', fontWeight: '500' },
                      isHighPriority && { color: '#dc2626' }, // ✅ Red title for HIGH
                    ]}
                    numberOfLines={1}
                  >
                    {item.title || 'Notification'}
                  </Text>
                  {/* ✅ PRIORITY BADGE */}
                  {isHighPriority && (
                    <View style={styles.priorityBadge}>
                      <Ionicons name="alert-circle" size={12} color="#dc2626" />
                      <Text style={styles.priorityBadgeText}>
                        HIGH PRIORITY
                      </Text>
                    </View>
                  )}
                </View>
                <Ionicons
                  name={isRead ? 'checkmark-done' : 'notifications'}
                  size={18}
                  color={
                    isHighPriority ? '#dc2626' : isRead ? '#94a3b8' : '#2563eb'
                  }
                />
              </View>
              <Text style={styles.message}>{item.message}</Text>
              <Text style={styles.time}>{formattedTime}</Text>
            </View>
          </View>
          {/* ✅ HIGH PRIORITY INDICATOR */}
          {isHighPriority && (
            <View style={styles.highPriorityIndicator}>
              <Ionicons name="alert" size={16} color="#dc2626" />
              <Text style={styles.highPriorityText}>
                Cannot dismiss - high priority
              </Text>
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* TOAST NOTIFICATION */}
      <Animated.View
        style={[styles.toast, { transform: [{ translateY: slideAnim }] }]}
      >
        <Ionicons name="notifications" size={20} color="#fff" />
        <Text style={styles.toastText}>New notification received!</Text>
      </Animated.View>

      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={26} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerText}>Notifications</Text>
      </View>

      {/* TABS */}
      <View style={styles.tabsWrapper}>
        {['NEW', 'SEEN'].map(tab => (
          <TouchableOpacity
            key={tab}
            style={[styles.tab, activeTab === tab && styles.activeTab]}
            onPress={() => setActiveTab(tab)}
          >
            <Text
              style={activeTab === tab ? styles.activeTabText : styles.tabText}
            >
              {tab} (
              {tab === 'NEW'
                ? unreadNotifications.length
                : readNotifications.length}
              )
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* LOADING STATE */}
      {loading ? (
        <View style={styles.centerContent}>
          <ActivityIndicator size="large" color="#2563eb" />
          <Text style={styles.loadingText}>Loading notifications...</Text>
        </View>
      ) : (
        /* NOTIFICATIONS LIST */
        <FlatList
          data={activeTab === 'NEW' ? unreadNotifications : readNotifications}
          keyExtractor={item => String(item._id)}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          onRefresh={onRefresh}
          refreshing={refreshing}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="notifications-off" size={48} color="#cbd5e1" />
              <Text style={styles.emptyText}>
                No {activeTab.toLowerCase()} notifications
              </Text>
            </View>
          }
        />
      )}

      {/* IMAGE VIEWER MODAL */}
      <Modal visible={viewerVisible} transparent onRequestClose={closeViewer}>
        <View style={styles.viewerHeader}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            {/* DOWNLOAD BUTTON */}
            {/* <TouchableOpacity
      style={{ marginRight: 20 }}
      onPress={downloadImage}
    >
      <Ionicons name="download-outline" size={28} color="#fff" />
    </TouchableOpacity> */}

            {/* CLOSE BUTTON */}
            <TouchableOpacity onPress={closeViewer}>
              <Ionicons name="close" size={30} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>
        {viewerImage && (
          <ImageViewer
            imageUrls={[{ url: viewerImage }]}
            enableSwipeDown
            onSwipeDown={closeViewer}
            onCancel={closeViewer}
            renderIndicator={() => null}
          />
        )}
      </Modal>

      {/* ✅ HIGH-PRIORITY NOTIFICATION CARD WITH COUNTDOWN & CLOSE */}
      {countdownVisible && highPriorityNotif && (
        <View style={styles.highPriorityOverlay}>
          <View style={styles.highPriorityCard}>
            {/* TOP BADGE - ONLY TITLE */}
            <View style={styles.topBadgeContainer}>
              <View style={styles.priorityBadgeTop}>
                <Ionicons name="alert-circle" size={16} color="#fff" />
                <Text style={styles.priorityBadgeTopText}>HIGH PRIORITY</Text>
              </View>
            </View>

            {/* IMAGE DISPLAY */}
            {(highPriorityNotif.image ||
              highPriorityNotif.imageUrl ||
              highPriorityNotif.image_path) && (
              <View style={styles.imageContainer}>
                <Image
                  source={{
                    uri: getImageUrl(
                      highPriorityNotif.image ||
                        highPriorityNotif.imageUrl ||
                        highPriorityNotif.image_path,
                    ),
                  }}
                  style={styles.highPriorityImage}
                  resizeMode="cover"
                  onError={error => {
                    console.log('❌ Image failed to load:', error);
                  }}
                  onLoad={() => {
                    console.log('✅ Image loaded successfully');
                  }}
                />
              </View>
            )}

            {/* CONTENT */}
            <View style={styles.contentContainer}>
              <Text style={styles.highPriorityTitle}>
                {highPriorityNotif.title}
              </Text>
              <Text style={styles.highPriorityMessage}>
                {highPriorityNotif.message}
              </Text>
            </View>

            {/* COUNTDOWN & CLOSE BUTTON SECTION */}
            <View style={styles.bottomActionContainer}>
              {countdownTimer > 0 && (
                <View style={styles.countdownSection}>
                  <Text style={styles.countdownLabel}>Closing in</Text>
                  <Text style={styles.countdownTimerLarge}>
                    {countdownTimer}s
                  </Text>
                </View>
              )}
              {countdownTimer === 0 && (
                <TouchableOpacity
                  style={styles.bottomCloseButton}
                  onPress={dismissHighPriorityNotification}
                >
                  <Ionicons name="close" size={28} color="#fff" />
                  <Text style={styles.bottomCloseText}>Close</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

/* ================= STYLES ================= */
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    backgroundColor: '#2563eb',
    paddingVertical: 18,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: Platform.OS === 'android' ? 45 : 0,
  },
  headerText: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '700',
    marginLeft: 12,
  },
  tabsWrapper: {
    flexDirection: 'row',
    margin: 12,
    backgroundColor: '#e5e7eb',
    borderRadius: 14,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 14,
  },
  activeTab: {
    backgroundColor: '#2563eb',
  },
  tabText: {
    color: '#374151',
    fontWeight: '600',
    fontSize: 13,
  },
  activeTabText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 13,
  },
  card: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 16,
    marginBottom: 14,
    elevation: 3,
    borderLeftWidth: 5,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1e3a8a',
    flex: 1,
    marginRight: 8,
  },
  message: {
    fontSize: 15,
    color: '#334155',
    marginTop: 8,
    flexWrap: 'wrap',
  },
  time: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 10,
    textAlign: 'right',
  },
  image: {
    width: 56,
    height: 56,
    borderRadius: 10,
    marginRight: 12,
  },
  toast: {
    position: 'absolute',
    top: 0,
    left: 20,
    right: 20,
    backgroundColor: '#1e293b',
    padding: 15,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 10000,
    elevation: 5,
  },
  toastText: {
    color: '#fff',
    marginLeft: 10,
    fontWeight: '600',
    fontSize: 14,
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    color: '#64748b',
    fontSize: 14,
  },
  listContent: {
    padding: 16,
    paddingBottom: 20,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 60,
  },
  emptyText: {
    textAlign: 'center',
    marginTop: 12,
    color: '#94a3b8',
    fontSize: 16,
  },
  viewerHeader: {
    position: 'absolute',
    top: 50,
    right: 20,
    zIndex: 9999,
  },
  // ✅ PRIORITY BADGE STYLES
  priorityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fee2e2',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginTop: 6,
    alignSelf: 'flex-start',
  },
  priorityBadgeText: {
    color: '#dc2626',
    fontSize: 10,
    fontWeight: '700',
    marginLeft: 4,
  },
  highPriorityIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fee2e2',
    paddingVertical: 8,
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#fecaca',
  },
  highPriorityText: {
    color: '#dc2626',
    fontSize: 11,
    fontWeight: '600',
    marginLeft: 6,
  },
  // ✅ HIGH-PRIORITY NOTIFICATION STYLES
  highPriorityOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 9998,
  },
  highPriorityCard: {
    width: '78%',
    backgroundColor: '#fff',
    borderRadius: 24,
    overflow: 'hidden',
    elevation: 28,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.35,
    shadowRadius: 22,
    borderWidth: 2,
    borderColor: '#fecaca',
  },
  topBadgeContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: '#fef2f2',
    borderBottomWidth: 1,
    borderBottomColor: '#fee2e2',
  },
  priorityBadgeTop: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#dc2626',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 24,
    elevation: 4,
    shadowColor: '#dc2626',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.4,
    shadowRadius: 6,
  },
  priorityBadgeTopText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '800',
    marginLeft: 6,
  },
  closeButtonNew: {
    backgroundColor: '#ef4444',
    borderRadius: 50,
    padding: 10,
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 44,
    minHeight: 44,
  },
  closeButtonDisabled: {
    backgroundColor: '#f87171',
    opacity: 0.7,
  },
  timerText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 12,
    marginTop: 2,
  },
  imageContainer: {
    width: '95%',
    height: 180,
    alignSelf: 'center',
    borderRadius: 18,
    overflow: 'hidden',
    marginTop: 20,
    backgroundColor: '#f8fafc',
    elevation: 3,
  },
  highPriorityImage: {
    width: '100%',
    height: 240,
    borderRadius: 0,
  },
  contentContainer: {
    paddingHorizontal: 18,
    paddingVertical: 20,
    backgroundColor: '#fff',
  },
  highPriorityTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0f172a',
    textAlign: 'center',
    marginBottom: 10,
    letterSpacing: 0.3,
  },
  highPriorityMessage: {
    fontSize: 14,
    color: '#475569',
    textAlign: 'center',
    lineHeight: 22,
    fontWeight: '500',
    letterSpacing: 0.2,
  },
  buttonContainer: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
  },
  doneButton: {
    backgroundColor: '#ef4444',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
    shadowColor: '#ef4444',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  doneButtonText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 16,
  },
  footerWarning: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fee2e2',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderTopWidth: 1,
    borderTopColor: '#fecaca',
  },
  footerText: {
    color: '#ef4444',
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 6,
    textAlign: 'center',
  },
  countdownText: {
    fontSize: 48,
    fontWeight: '800',
    color: '#ef4444',
    marginVertical: 12,
  },
  countdownBadge: {
    backgroundColor: '#fff7ed',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    alignSelf: 'center',
    marginTop: 15,
  },

  bottomActionContainer: {
    paddingHorizontal: 18,
    paddingVertical: 18,
    backgroundColor: '#fef2f2',
    borderTopWidth: 1,
    borderTopColor: '#fee2e2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  countdownSection: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  countdownLabel: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '600',
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  countdownTimerLarge: {
    fontSize: 48,
    fontWeight: '900',
    color: '#dc2626',
    textAlign: 'center',
  },
  bottomCloseButton: {
    backgroundColor: '#dc2626',
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 28,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 6,
    shadowColor: '#dc2626',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
  },
  bottomCloseText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 16,
    marginLeft: 8,
  },
  countdownBadgeText: {
    color: '#ea580c',
    fontWeight: '700',
    fontSize: 13,
  },
});
