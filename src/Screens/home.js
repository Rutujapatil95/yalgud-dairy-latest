import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  StatusBar,
  TouchableOpacity,
  SectionList,
  Dimensions,
  ActivityIndicator,
  AppState,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';

import axios from 'axios';
import io from 'socket.io-client';
import { useSelector } from 'react-redux';
import {
  useNavigation,
  useRoute,
  useFocusEffect,
} from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { Animated } from 'react-native';

import { BASE_URL } from '@env';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const wp = p => SCREEN_WIDTH * (p / 100);
const hp = p => SCREEN_HEIGHT * (p / 100);
const isTablet = SCREEN_WIDTH >= 768;
const scale = n => (isTablet ? n * 1.35 : n);
const scaleFont = size => (SCREEN_WIDTH / 375) * size;

const headerBackgroundColor = '#4A90E2';
const footerHeight = hp(8);

const ExploreContent = ({ agentCode }) => {
  const [groupedData, setGroupedData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [jwtToken, setJwtToken] = useState(null);

  const navigation = useNavigation();

  useEffect(() => {
    AsyncStorage.getItem('jwt_token').then(setJwtToken);
  }, []);

  useEffect(() => {
    if (!jwtToken) return;

    let mounted = true;

    axios
      .get(`${BASE_URL}/api/categories/`, {
        headers: { Authorization: `Bearer ${jwtToken}` },
      })
      .then(res => {
        const categories = Array.isArray(res.data?.data) ? res.data.data : [];

        const grouped = categories.reduce((acc, item) => {
          const titleEnglish = item.groupTitleEnglish || 'Other';
          const titleMarathi = item.groupTitleMarathi || '';

          const cat = {
            _id: item._id,
            nameEnglish: item.nameEnglish,
            nameMarathi: item.nameMarathi,
            descriptionEnglish: item.descriptionEnglish,
            descriptionMarathi: item.descriptionMarathi,
            image: item.image.startsWith('http')
              ? item.image
              : `${BASE_URL}${item.image.startsWith('/') ? '' : '/'}${
                  item.image
                }`,
            DeptCode: item.DeptCode,
          };

          const group = acc.find(g => g.titleEnglish === titleEnglish);
          group
            ? group.data.push(cat)
            : acc.push({
                titleEnglish,
                titleMarathi,
                data: [cat],
              });

          return acc;
        }, []);

        if (mounted) setGroupedData(grouped);
      })
      .finally(() => mounted && setLoading(false));

    return () => (mounted = false);
  }, [jwtToken]);

  if (loading) {
    return (
      <ActivityIndicator
        size="large"
        color="#4A90E2"
        style={{ marginTop: hp(5) }}
      />
    );
  }

  return (
    <SectionList
      sections={groupedData}
      keyExtractor={item => item._id}
      renderSectionHeader={({ section }) => (
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionHeaderText}>
            {section.titleEnglish} / {section.titleMarathi}
          </Text>
        </View>
      )}
      renderItem={({ item, section }) => (
        <TouchableOpacity
          style={styles.card}
          onPress={() =>
            navigation.navigate('ProductScreen', {
              DeptCode: item.DeptCode,
              AgentCode: agentCode,
              Status: 0,
              ItemType: 2,
              GroupTitle: section.titleEnglish,
            })
          }
        >
          <Image source={{ uri: item.image }} style={styles.cardImage} />
          <View style={{ flex: 1, paddingLeft: wp(3) }}>
            <Text style={styles.cardTitle}>{item.nameEnglish}</Text>
            <Text style={styles.cardTitle}>{item.nameMarathi}</Text>
            <Text style={styles.cardDesc}>{item.descriptionEnglish}</Text>
            <Text style={styles.cardDesc}>{item.descriptionMarathi}</Text>
          </View>
        </TouchableOpacity>
      )}
      style={{ flex: 1 }}
      contentContainerStyle={{
        padding: wp(3),
        flexGrow: 1,
      }}
    />
  );
};

/* ======================================================
   Horizontal Scroll Notice
====================================================== */
const HorizontalScrollNotice = ({ text }) => {
  const translateX = useRef(new Animated.Value(SCREEN_WIDTH)).current;

  useEffect(() => {
    const start = () => {
      translateX.setValue(SCREEN_WIDTH);
      Animated.timing(translateX, {
        toValue: -SCREEN_WIDTH * 2,
        duration: 14000,
        useNativeDriver: true,
      }).start(start);
    };
    start();
  }, []);

  return (
    <View style={styles.noticeContainer}>
      <Animated.Text
        ellipsizeMode="clip"
        style={[styles.noticeText, { transform: [{ translateX }] }]}
      >
        {text}
      </Animated.Text>
    </View>
  );
};

/* ======================================================
   Home Screen
====================================================== */
const Home = () => {
  const cartItems = useSelector(state => state.cart.items || []);
  const cartCount = cartItems.length;

  const navigation = useNavigation();
  const route = useRoute();

  const [agentCode, setAgentCode] = useState(route?.params?.agentCode || null);
  const [deptCode, setDeptCode] = useState(route?.params?.deptCode || null);
  const [routeCode, setRouteCode] = useState(null);

  const [notificationCount, setNotificationCount] = useState(0);
  const [isOrderAllowed, setIsOrderAllowed] = useState(true);
  const [orderNoticeText, setOrderNoticeText] = useState('');
  const [showOrderNotice, setShowOrderNotice] = useState(false);

  // ✅ LOW PRIORITY NOTIFICATION STATES
  const [lowPriorityNotif, setLowPriorityNotif] = useState(null);
  const [showLowPriorityBanner, setShowLowPriorityBanner] = useState(false);

  const socketRef = useRef(null);
  const lastFetchTimeRef = useRef(0);
  const insets = useSafeAreaInsets();
  const lowPriorityTimeoutRef = useRef(null);

  /* ================= LOAD CODES ================= */
  useEffect(() => {
    const loadCodes = async () => {
      try {
        const agent = await AsyncStorage.getItem('saved_agent_code');
        if (agent && agent !== '') {
          setAgentCode(agent);
          console.log('[home.js] ✅ Loaded agentCode:', agent);
        }

        let dept = await AsyncStorage.getItem('deptCode');
        // Filter out empty strings
        if (dept === '') dept = null;

        if (!dept) {
          // Try alternative keys
          dept =
            (await AsyncStorage.getItem('DeptCode')) ||
            (await AsyncStorage.getItem('department')) ||
            (await AsyncStorage.getItem('dept'));
          // Filter out empty strings from alternatives
          if (dept === '') dept = null;
        }

        if (dept) {
          setDeptCode(dept);
          console.log('[home.js] ✅ Loaded deptCode:', dept);
        } else {
          console.warn('[home.js] ⚠️ deptCode not found, will use fallback');
        }

        let route = await AsyncStorage.getItem('saved_route_code');
        if (!route) {
          const legacy = await AsyncStorage.getItem('SalesRouteCode');
          if (legacy) {
            await AsyncStorage.setItem('saved_route_code', legacy);
            route = legacy;
          }
        }
        if (route) setRouteCode(Number(route));
      } catch (err) {
        console.error('[home.js] Error loading codes:', err);
      }
    };
    loadCodes();
  }, []);

  /* ================= NOTIFICATIONS ================= */
  const fetchNotificationCount = async (skipCache = false) => {
    if (!agentCode) {
      console.log('[home.js] ⚠️ No agentCode, skipping badge fetch');
      return;
    }

    // Skip if fetched very recently (within 1 second)
    const now = Date.now();
    if (!skipCache && now - lastFetchTimeRef.current < 1000) {
      console.log('[home.js] ⏭️ Skipping badge fetch (cached)');
      return;
    }
    lastFetchTimeRef.current = now;

    try {
      console.log(
        '[home.js] 🔄 Fetching badge count for agentCode:',
        agentCode,
      );
      const jwtToken = await AsyncStorage.getItem('jwt_token');
      const res = await axios.get(
        `${BASE_URL}/api/notifications/${agentCode}`,
        {
          headers: jwtToken ? { Authorization: `Bearer ${jwtToken}` } : {},
        },
      );
      console.log(
        '[home.js] 📊 API Response notifications:',
        res.data?.notifications?.length || 0,
      );
      const allNotifications = res.data?.notifications || [];
      console.log(
        '[home.js] 🔍 DEBUG - Full API Response:',
        JSON.stringify(res.data, null, 2),
      );
      const unread = allNotifications.filter(
        n => !(n.isReadByThisAgent ?? n.isRead ?? false),
      ).length;
      console.log(
        `[home.js] ✅ Badge count updated: ${unread} unread notifications`,
      );
      console.log(
        '[home.js] 📋 Unread notifications:',
        allNotifications
          .filter(n => !n.isRead)
          .map(n => ({ id: n._id, title: n.title, isRead: n.isRead })),
      );
      console.log(
        '[home.js] 📋 Read notifications:',
        allNotifications
          .filter(n => n.isRead)
          .map(n => ({ id: n._id, title: n.title, isRead: n.isRead })),
      );
      setNotificationCount(unread);
    } catch (error) {
      console.log(
        '[home.js] ❌ Error fetching notification count:',
        error.message,
      );
    }
  };

  const checkOrderStatus = async () => {
    if (!routeCode) return;

    try {
      const res = await axios.get(
        `${BASE_URL}/api/orders/route/${routeCode}/status`,
      );

      const { status, startTime, endTime } = res.data;

      if (status === 'EXPIRED' || status === 'BLOCKED') {
        setIsOrderAllowed(false);
        setOrderNoticeText(
          `⚠️ Orders closed. Order time was ${startTime} – ${endTime}. Please try later.`,
        );
        setShowOrderNotice(true);
      } else {
        setIsOrderAllowed(true);
        setShowOrderNotice(false);
      }
    } catch {}
  };

  useFocusEffect(
    useCallback(() => {
      console.log('[home.js] 🎯 Home screen focused - refetching badge');
      fetchNotificationCount(true); // Force fetch, skip cache
      checkOrderStatus();
    }, [agentCode, routeCode]),
  );

  useEffect(() => {
    if (!routeCode) return;
    const interval = setInterval(checkOrderStatus, 30000);
    return () => clearInterval(interval);
  }, [routeCode]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') {
        checkOrderStatus();
      }
    });
    return () => sub.remove();
  }, [routeCode]);

  useEffect(() => {
    if (!agentCode) return;

    socketRef.current = io(BASE_URL, { transports: ['websocket'] });

    socketRef.current.on('connect', () => {
      console.log('[home.js] Socket connected');
      socketRef.current.emit('join-agent', String(agentCode));
    });

    socketRef.current.on('new-notification', data => {
      console.log(
        '📬 [home.js] LOW PRIORITY notification received:',
        data.title,
      );
      if (!(data?.isReadByThisAgent ?? data?.isRead ?? false)) {
        setNotificationCount(p => p + 1);
      }

      // ✅ Show low-priority banner on home screen only
      setLowPriorityNotif(data);
      setShowLowPriorityBanner(true);

      // Auto-dismiss after 5 seconds
      if (lowPriorityTimeoutRef.current) {
        clearTimeout(lowPriorityTimeoutRef.current);
      }
      lowPriorityTimeoutRef.current = setTimeout(() => {
        setShowLowPriorityBanner(false);
      }, 5000);
    });

    socketRef.current.on('notification-read', data => {
      console.log(
        '[home.js] 🔔 Notification marked as read event received:',
        data,
      );
      console.log('[home.js] Old badge count:', notificationCount);
      // Refetch count when a notification is marked as read
      setTimeout(() => {
        console.log('[home.js] ⏱️ Refetching badge after 1000ms delay');
        fetchNotificationCount(true); // Force skip cache
      }, 1000);
    });

    socketRef.current.on('all-notifications-read', data => {
      console.log(
        '[home.js] 🔔 All notifications marked as read event received:',
        data,
      );
      console.log(
        '[home.js] All notifications are now read, setting badge to 0',
      );
      setNotificationCount(0);
    });

    socketRef.current.on('order-status-update', data => {
      const { status, startTime, endTime } = data;

      if (status === 'EXPIRED' || status === 'BLOCKED') {
        setIsOrderAllowed(false);
        setOrderNoticeText(
          `⚠️ Orders closed. Order time was ${startTime} – ${endTime}.`,
        );
        setShowOrderNotice(true);
      } else {
        setIsOrderAllowed(true);
        setShowOrderNotice(false);
      }
    });

    return () => {
      if (lowPriorityTimeoutRef.current) {
        clearTimeout(lowPriorityTimeoutRef.current);
      }
      socketRef.current?.disconnect();
    };
  }, [agentCode]);

  /* ================= LOW PRIORITY NOTIFICATION HANDLER ================= */
  const dismissLowPriorityBanner = () => {
    setShowLowPriorityBanner(false);
    if (lowPriorityTimeoutRef.current) {
      clearTimeout(lowPriorityTimeoutRef.current);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <StatusBar
        backgroundColor={headerBackgroundColor}
        barStyle="light-content"
      />

      {/* HEADER */}
      <View style={styles.headerContainer}>
        <View style={styles.headerRow}>
          <Image
            source={require('../Images/logoto.png')}
            style={{ width: wp(12), height: wp(12) }}
          />

          <View style={styles.storeInfoContainer}>
            <Text style={styles.storeName}>Yalgud</Text>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            {/* 🎤 Smart Voice Order */}
            {/* <TouchableOpacity
              onPress={() => navigation.navigate('SmartOrderScreen')}
              style={{ marginRight: wp(4) }}
            >
              <Ionicons name="mic" size={scale(26)} color="#fff" />
            </TouchableOpacity> */}

            {/* Notifications */}
            <TouchableOpacity
              onPress={() =>
                navigation.navigate('NotificationScreen', { agentCode })
              }
              style={{ marginRight: wp(4) }}
            >
              <Ionicons name="notifications" size={scale(26)} color="#fff" />
              {notificationCount > 0 && (
                <View style={styles.cartBadge}>
                  <Text style={styles.cartBadgeText}>{notificationCount}</Text>
                </View>
              )}
            </TouchableOpacity>

            {/* Cart */}
            <TouchableOpacity
              onPress={() =>
                navigation.navigate('AddToCartScreen', {
                  agentCode,
                  deptCode,
                })
              }
            >
              <Ionicons name="cart" size={scale(28)} color="#fff" />
              {cartCount > 0 && (
                <View style={styles.cartBadge}>
                  <Text style={styles.cartBadgeText}>{cartCount}</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {showOrderNotice && <HorizontalScrollNotice text={orderNoticeText} />}

      {/* LOW PRIORITY NOTIFICATION BANNER */}
      {showLowPriorityBanner && lowPriorityNotif && (
        <View style={styles.lowPriorityBanner}>
          <View style={styles.bannerContent}>
            <Ionicons
              name="information-circle"
              size={20}
              color="#2563eb"
              style={styles.bannerIcon}
            />
            <View style={styles.bannerTextContainer}>
              <Text style={styles.bannerTitle} numberOfLines={1}>
                {lowPriorityNotif.title}
              </Text>
              <Text style={styles.bannerMessage} numberOfLines={1}>
                {lowPriorityNotif.message}
              </Text>
            </View>
          </View>
          <TouchableOpacity
            onPress={dismissLowPriorityBanner}
            style={styles.bannerCloseButton}
          >
            <Ionicons name="close" size={18} color="#2563eb" />
          </TouchableOpacity>
        </View>
      )}

      <View style={{ flex: 1 }}>
        <ExploreContent agentCode={agentCode} />
      </View>
      <View
        style={[
          styles.footer,
          {
            paddingBottom: Math.max(insets.bottom, 4),
          },
        ]}
      >
        {[
          { tab: 'Home', icon: 'home' },
          { tab: 'History', icon: 'time' },
          { tab: 'Quick Search', icon: 'search', screen: 'SearchItemsScreen' },
          { tab: 'Template', icon: 'albums' },
          { tab: 'Profile', icon: 'person' },
        ].map(({ tab, icon, screen }) => (
          <TouchableOpacity
            key={tab}
            style={styles.navButton}
            onPress={() =>
              navigation.navigate(
                screen ? screen : tab === 'Home' ? 'home' : `${tab}Screen`,
                { agentCode },
              )
            }
          >
            <Ionicons name={icon} size={22} color="#fff" />
            <Text style={styles.navText}>{tab}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </SafeAreaView>
  );
};

export default Home;

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#fff' },

  headerContainer: {
    paddingTop: hp(5),
    paddingBottom: hp(2),
    paddingHorizontal: wp(5),
    backgroundColor: headerBackgroundColor,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  storeInfoContainer: { flex: 1, alignItems: 'center' },
  storeName: {
    fontSize: scale(wp(5)),
    fontWeight: 'bold',
    color: '#fff',
    marginRight: -wp(14),
  },

  sectionHeader: {
    backgroundColor: '#4A90E2',
    padding: hp(1.2),
    borderRadius: scale(8),
    marginTop: hp(2),
  },
  sectionHeaderText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: scale(wp(4)),
  },

  card: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: scale(12),
    padding: wp(3),
    marginBottom: hp(1.5),
  },
  cardImage: {
    width: wp(35),
    height: hp(17),
    borderRadius: scale(10),
  },
  cardTitle: { fontWeight: 'bold', fontSize: scale(wp(4.3)) },
  cardDesc: { fontSize: scale(wp(3.7)), color: '#555' },

  noticeContainer: {
    height: 38,
    backgroundColor: '#D32F2F',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  noticeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
    paddingHorizontal: 16,
  },

  footer: {
    position: 'absolute',
    bottom: 0,
    width: SCREEN_WIDTH,
    backgroundColor: '#2380FB',
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingTop: 8,
    paddingBottom: 8,
  },
  navButton: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  navText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: scaleFont(11),
    marginTop: 3,
    textAlign: 'center',
  },
  cartBadge: {
    position: 'absolute',
    right: -8,
    top: -5,
    backgroundColor: 'red',
    borderRadius: scale(10),
    width: scale(18),
    height: scale(18),
    justifyContent: 'center',
    alignItems: 'center',
  },
  cartBadgeText: {
    color: '#fff',
    fontSize: scale(10),
    fontWeight: 'bold',
  },
  searchHighlight: {
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderRadius: scale(14),
    paddingVertical: hp(0.6),
  },

  // ✅ LOW PRIORITY NOTIFICATION BANNER
  lowPriorityBanner: {
    backgroundColor: '#dbeafe',
    borderBottomWidth: 2,
    borderBottomColor: '#2563eb',
    paddingHorizontal: wp(4),
    paddingVertical: hp(1.5),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bannerContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  bannerIcon: {
    marginRight: wp(3),
  },
  bannerTextContainer: {
    flex: 1,
  },
  bannerTitle: {
    fontSize: scaleFont(14),
    fontWeight: '700',
    color: '#1e40af',
    marginBottom: 2,
  },
  bannerMessage: {
    fontSize: scaleFont(12),
    color: '#2563eb',
    fontWeight: '500',
  },
  bannerCloseButton: {
    padding: wp(2),
    marginLeft: wp(2),
  },
});
