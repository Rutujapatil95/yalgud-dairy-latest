import React, { createContext, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Image,
  ScrollView,
  Animated,
  Dimensions,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import io from 'socket.io-client';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { BASE_URL } from '@env';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

export const NotificationContext = createContext(null);

export default function GlobalNotificationProvider({ children }) {
  const [highPriorityNotifications, setHighPriorityNotifications] = useState(
    [],
  );
  const [currentHighPriorityIndex, setCurrentHighPriorityIndex] = useState(0);
  const [countdownTimer, setCountdownTimer] = useState(10);
  const [showCloseButton, setShowCloseButton] = useState(false);

  const socketRef = useRef(null);
  const countdownIntervalRef = useRef(null);
  const scaleAnim = useRef(new Animated.Value(0.95)).current;
  const timerRotateAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const initSocket = async () => {
      const AgentCode = await AsyncStorage.getItem('saved_agent_code');
      if (!AgentCode) return;

      socketRef.current = io(BASE_URL, {
        transports: ['websocket'],
      });

      socketRef.current.emit('join-agent', AgentCode);

      // ✅ HIGH PRIORITY ONLY: Show non-dismissible modal overlay globally
      socketRef.current.on('high-priority-notification', data => {
        console.log(
          '🚨 [GlobalNotifier] HIGH PRIORITY notification received:',
          JSON.stringify(data, null, 2),
        );

        handleHighPriorityNotification(data);
      });
    };

    initSocket();

    return () => {
      socketRef.current?.disconnect();
    };
  }, []);

  // ✅ Handle HIGH PRIORITY notifications
  const handleHighPriorityNotification = notification => {
    setHighPriorityNotifications(prev => [...prev, notification]);

    // Reset countdown and close button for new notification
    setCountdownTimer(10);
    setShowCloseButton(false);

    // Clear any existing countdown
    if (countdownIntervalRef.current) {
      clearInterval(countdownIntervalRef.current);
    }

    // Start countdown animation
    Animated.timing(scaleAnim, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();

    // Start 10-second countdown
    countdownIntervalRef.current = setInterval(() => {
      setCountdownTimer(prev => {
        if (prev <= 1) {
          clearInterval(countdownIntervalRef.current);
          setShowCloseButton(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    console.log(
      '🚨 [GlobalNotifier] Added HIGH PRIORITY notification, total:',
      highPriorityNotifications.length + 1,
    );
  };

  // ✅ Move to next HIGH PRIORITY notification
  const moveToNextHighPriority = () => {
    // Clear countdown
    if (countdownIntervalRef.current) {
      clearInterval(countdownIntervalRef.current);
    }

    if (currentHighPriorityIndex < highPriorityNotifications.length - 1) {
      setCurrentHighPriorityIndex(prev => prev + 1);
      // Reset countdown for next notification
      setCountdownTimer(10);
      setShowCloseButton(false);

      // Restart countdown
      countdownIntervalRef.current = setInterval(() => {
        setCountdownTimer(prev => {
          if (prev <= 1) {
            clearInterval(countdownIntervalRef.current);
            setShowCloseButton(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      // All HIGH PRIORITY notifications shown, close modal
      setHighPriorityNotifications([]);
      setCurrentHighPriorityIndex(0);
      setCountdownTimer(10);
      setShowCloseButton(false);
    }
  };

  // ✅ Close button handler
  const handleCloseNotification = () => {
    if (countdownIntervalRef.current) {
      clearInterval(countdownIntervalRef.current);
    }
    moveToNextHighPriority();
  };

  const currentHighPriority =
    highPriorityNotifications[currentHighPriorityIndex];
  const imageUrl =
    currentHighPriority?.image ||
    currentHighPriority?.imageUrl ||
    currentHighPriority?.image_path;

  return (
    <NotificationContext.Provider
      value={{ highPriorityNotifications, setHighPriorityNotifications }}
    >
      {children}

      {/* HIGH PRIORITY MODAL - NON-DISMISSIBLE GLOBALLY */}
      {currentHighPriority && (
        <Modal
          visible={!!currentHighPriority}
          transparent
          hardwareAccelerated
          animationType="fade"
        >
          <View style={styles.highPriorityContainer}>
            {/* PRIORITY BADGE */}
            <View style={styles.priorityBadge}>
              <Ionicons name="alert-circle" size={20} color="#fff" />
              <Text style={styles.priorityBadgeText}>HIGH PRIORITY</Text>
            </View>

            {/* CONTENT CARD WITH SCALE ANIMATION */}
            <Animated.View
              style={[
                styles.highPriorityCard,
                { transform: [{ scale: scaleAnim }] },
              ]}
            >
              {/* CLOSE BUTTON - APPEARS AFTER COUNTDOWN */}
              {showCloseButton && (
                <TouchableOpacity
                  style={styles.closeButton}
                  activeOpacity={0.7}
                  onPress={handleCloseNotification}
                >
                  <Ionicons name="close" size={24} color="#fff" />
                </TouchableOpacity>
              )}

              {/* PRIORITY ICON ACCENT */}
              <View style={styles.iconAccent}>
                <Ionicons name="alert-circle" size={32} color="#dc2626" />
              </View>

              {/* IMAGE (if available) */}
              {imageUrl && (
                <Image
                  source={{ uri: imageUrl }}
                  style={styles.highPriorityImage}
                  resizeMode="contain"
                />
              )}

              {/* TITLE */}
              <View style={styles.titleContainer}>
                <Text style={styles.highPriorityTitle}>
                  {currentHighPriority.title}
                </Text>
              </View>

              {/* MESSAGE */}
              <ScrollView
                style={styles.messageScroll}
                showsVerticalScrollIndicator={false}
              >
                <Text style={styles.highPriorityMessage}>
                  {currentHighPriority.message}
                </Text>
              </ScrollView>

              {/* COUNTDOWN TIMER - 10 SECONDS WITH PROGRESS */}
              {!showCloseButton && (
                <View style={styles.countdownContainer}>
                  <View style={styles.countdownCircle}>
                    <View style={styles.countdownInner}>
                      <Text style={styles.countdownNumber}>
                        {countdownTimer}
                      </Text>
                      <Text style={styles.countdownUnit}>sec</Text>
                    </View>
                    {/* Progress ring effect */}
                    <View
                      style={[
                        styles.progressRing,
                        {
                          borderTopColor: '#dc2626',
                          borderRightColor: `rgba(220, 38, 38, ${
                            0.3 + (countdownTimer / 10) * 0.7
                          })`,
                          borderBottomColor: '#dc2626',
                          borderLeftColor: `rgba(220, 38, 38, ${0.3})`,
                        },
                      ]}
                    />
                  </View>
                  <Text style={styles.countdownHint}>
                    Waiting for acknowledgment...
                  </Text>
                </View>
              )}

              {/* INDICATOR: X of Y */}
              <Text style={styles.notificationIndicator}>
                {currentHighPriorityIndex + 1} of{' '}
                {highPriorityNotifications.length}
              </Text>

              {/* NEXT BUTTON - Visible always */}
              <TouchableOpacity
                style={styles.nextButton}
                activeOpacity={0.7}
                onPress={moveToNextHighPriority}
              >
                <Text style={styles.nextButtonText}>
                  {currentHighPriorityIndex <
                  highPriorityNotifications.length - 1
                    ? 'Next'
                    : 'Done'}
                </Text>
                <Ionicons name="arrow-forward" size={18} color="#fff" />
              </TouchableOpacity>

              {/* NOTE: Cannot dismiss - HIGH PRIORITY must be acknowledged */}
              <View style={styles.disclaimerContainer}>
                <Ionicons name="warning" size={14} color="#dc2626" />
                <Text style={styles.disclaimerContainerText}>
                  Non-dismissible high-priority notification
                </Text>
              </View>
            </Animated.View>
          </View>
        </Modal>
      )}
    </NotificationContext.Provider>
  );
}

const styles = StyleSheet.create({
  // ✅ HIGH PRIORITY STYLES - ENHANCED & PROFESSIONAL
  highPriorityContainer: {
    flex: 1,
    backgroundColor: 'rgba(5, 10, 25, 0.97)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  priorityBadge: {
    position: 'absolute',
    top: 50,
    backgroundColor: '#dc2626',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 32,
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 10001,
    elevation: 14,
    shadowColor: '#991b1b',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.6,
    shadowRadius: 16,
  },
  priorityBadgeText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '900',
    marginLeft: 12,
    letterSpacing: 1.2,
  },
  highPriorityCard: {
    backgroundColor: '#fff',
    borderRadius: 32,
    padding: 36,
    width: '100%',
    maxHeight: '85%',
    borderWidth: 3,
    borderColor: '#fed7d7',
    elevation: 28,
    shadowColor: '#991b1b',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.45,
    shadowRadius: 28,
  },
  iconAccent: {
    position: 'absolute',
    top: -32,
    right: 32,
    backgroundColor: '#fef2f2',
    borderRadius: 50,
    width: 76,
    height: 76,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 5,
    borderColor: '#fed7d7',
    zIndex: 10002,
    elevation: 14,
    shadowColor: '#dc2626',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
  },
  titleContainer: {
    marginTop: 16,
    marginBottom: 14,
    paddingBottom: 14,
    borderBottomWidth: 2,
    borderBottomColor: '#f5f5f5',
  },
  highPriorityImage: {
    width: '100%',
    height: 260,
    borderRadius: 20,
    marginBottom: 32,
    backgroundColor: '#f9fafb',
    borderWidth: 2,
    borderColor: '#e5e5e5',
  },
  highPriorityTitle: {
    fontSize: 32,
    fontWeight: '900',
    color: '#0f172a',
    marginBottom: 8,
    letterSpacing: -1,
    lineHeight: 40,
  },
  messageScroll: {
    maxHeight: 180,
    marginBottom: 28,
  },
  highPriorityMessage: {
    fontSize: 16,
    color: '#475569',
    lineHeight: 30,
    fontWeight: '500',
    letterSpacing: 0.3,
  },
  notificationIndicator: {
    fontSize: 14,
    color: '#cbd5e1',
    textAlign: 'center',
    marginBottom: 22,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  nextButton: {
    backgroundColor: '#dc2626',
    paddingVertical: 18,
    paddingHorizontal: 32,
    borderRadius: 16,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 18,
    elevation: 12,
    shadowColor: '#991b1b',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.45,
    shadowRadius: 14,
  },
  nextButtonText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '900',
    marginRight: 12,
    letterSpacing: 0.6,
  },
  disclaimerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fef2f2',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 12,
    borderLeftWidth: 5,
    borderLeftColor: '#dc2626',
    marginTop: 4,
  },
  disclaimerContainerText: {
    fontSize: 13,
    color: '#7f1d1d',
    fontWeight: '800',
    letterSpacing: 0.4,
    marginLeft: 12,
  },

  // ✅ NEW: COUNTDOWN TIMER STYLES - PROFESSIONAL CIRCULAR DESIGN
  countdownContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 28,
    paddingVertical: 32,
    paddingHorizontal: 24,
    backgroundColor: 'linear-gradient(135deg, #fef2f2 0%, #fecaca 100%)',
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#fed7d7',
    elevation: 8,
    shadowColor: '#dc2626',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  countdownCircle: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    elevation: 6,
    shadowColor: '#dc2626',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    position: 'relative',
  },
  countdownInner: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  countdownNumber: {
    fontSize: 64,
    fontWeight: '900',
    color: '#dc2626',
    letterSpacing: -2,
  },
  countdownUnit: {
    fontSize: 14,
    color: '#991b1b',
    fontWeight: '800',
    marginTop: -4,
    letterSpacing: 0.5,
  },
  progressRing: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 6,
    borderTopColor: '#dc2626',
    borderRightColor: 'rgba(220, 38, 38, 0.4)',
    borderBottomColor: '#dc2626',
    borderLeftColor: 'rgba(220, 38, 38, 0.3)',
  },
  countdownHint: {
    fontSize: 13,
    color: '#991b1b',
    fontWeight: '700',
    marginTop: 12,
    letterSpacing: 0.3,
    textAlign: 'center',
  },

  // ✅ NEW: CLOSE BUTTON STYLES - PROFESSIONAL
  closeButton: {
    position: 'absolute',
    top: 18,
    right: 18,
    backgroundColor: '#dc2626',
    borderRadius: 32,
    width: 64,
    height: 64,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10003,
    elevation: 16,
    shadowColor: '#991b1b',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 14,
  },
});
