import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
  Alert,
  Modal,
  TextInput,
  Dimensions,
  StatusBar,
  BackHandler,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useDispatch } from 'react-redux';
import { useSelector } from 'react-redux';

import { clearCart } from '../../redux/cartSlice';
import {
  useNavigation,
  useFocusEffect,
  useRoute,
} from '@react-navigation/native';

import { BASE_URL } from '@env';
import { getDeptCodeFromItem } from '../utils/dashboardUtils';
const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const wp = p => (SCREEN_WIDTH * p) / 100;
const hp = p => (SCREEN_HEIGHT * p) / 100;
const responsiveFont = f => Math.max(12, Math.round(f * (SCREEN_WIDTH / 375)));

const CheckoutScreen = () => {
  const insets = useSafeAreaInsets();
  const route = useRoute();
  const navigation = useNavigation();
  const dispatch = useDispatch();

  const {
    selectedItems = [],
    agentCode: navAgent,
    deptCode: navDept,
  } = route.params || {};

  const cartItems = useSelector(state => state.cart?.items ?? []);
  console.log('CART ITEMS AT CHECKOUT:', cartItems);
  const hasTemplateItem = cartItems.some(
    item => item?.templateId !== null && item?.templateId !== undefined,
  );

  const [agentCode, setAgentCode] = useState(null);
  const [deptCode, setDeptCode] = useState(null);
  const [salesRouteCode, setSalesRouteCode] = useState(null);
  const [bankCode, setBankCode] = useState(null);
  const [bankType, setBankType] = useState('');
  const [loading, setLoading] = useState(false);
  const [orderProcessing, setOrderProcessing] = useState(false);
  const [currentOrderId, setCurrentOrderId] = useState(null);
  const [qtyChangeModal, setQtyChangeModal] = useState(null); 

  const [jwtToken, setJwtToken] = useState(null);

  const [showActionPopup, setShowActionPopup] = useState(false);
  const [showTemplatePopup, setShowTemplatePopup] = useState(false);
  const [templateName, setTemplateName] = useState('');

  const [templates, setTemplates] = useState([]);
  const [filteredTemplates, setFilteredTemplates] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState(null);

  const [deptLoading, setDeptLoading] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      const token = await AsyncStorage.getItem('jwt_token');
      const savedAgentCode = await AsyncStorage.getItem('saved_agent_code');
      const savedDeviceId = await AsyncStorage.getItem('saved_device_id');

      const response = await axios.post(
        `${BASE_URL}/api/agent/login`,
        {
          agentCode: savedAgentCode,
          deviceId: savedDeviceId,
        },
        {
          headers: {
            'Content-Type': 'application/json',
          },
        },
      );

      const legacyAgent = await AsyncStorage.getItem('agentCode');
      const storedAgent = savedAgentCode ?? legacyAgent;

      const storedDept = await AsyncStorage.getItem('deptCode');
      const agentDataStr = await AsyncStorage.getItem('agentData');

      console.log('LOGIN API RESPONSE:', response.data);

      const routeCode = response?.data?.data?.SalesRouteCode;

      console.log('ROUTE CODE FROM API:', routeCode);

      setSalesRouteCode(Number(routeCode));

      const storedBank = await AsyncStorage.getItem('BankCode');

      if (legacyAgent && !savedAgentCode) {
        try {
          await AsyncStorage.setItem('saved_agent_code', legacyAgent);
        } catch (e) {
          console.log('Failed to migrate legacy agent key', e);
        }
      }

      console.log('ASYNC LOADED:', {
        storedAgent,
        savedAgentCode,
        legacyAgent,
        storedDept,
        routeCode,
        storedBank,
        token,
      });
      const parsedNavAgent = Number(navAgent);

      const finalAgent = Number.isFinite(parsedNavAgent)
        ? parsedNavAgent
        : storedAgent
        ? Number(storedAgent)
        : null;

      setAgentCode(finalAgent);

      const parsedNavDept = Number(navDept);

      const finalDept = Number.isFinite(parsedNavDept)
        ? parsedNavDept
        : storedDept
        ? Number(storedDept)
        : null;

      setDeptCode(finalDept);

      setJwtToken(token || null);
      setBankCode(storedBank);

      const bankTypeValue =
        storedBank === '1' ? 'Cash' : storedBank === '2' ? 'Credit' : 'Unknown';
      setBankType(bankTypeValue);
    };

    loadData();
  }, []);

  const authHeader = {
    headers: {
      Authorization: `Bearer ${jwtToken}`,
      'Content-Type': 'application/json',
    },
  };

  useEffect(() => {
    if (agentCode && jwtToken) {
      fetchTemplates(agentCode);
    }
  }, [agentCode, jwtToken]);

  const fetchTemplates = async currentAgentCode => {
    try {
      const res = await axios.get(`${BASE_URL}/api/templates`, {
        ...authHeader,
        params: { agentCode: currentAgentCode },
      });

      let all = [];

      if (Array.isArray(res.data?.templates)) {
        all = res.data.templates;
      } else {
        if (Array.isArray(res.data?.Popular))
          all = [...all, ...res.data.Popular];
        if (Array.isArray(res.data?.AddOn)) all = [...all, ...res.data.AddOn];
      }

      setTemplates(all);
    } catch (err) {
      console.log('Template fetch error:', err?.response?.data || err.message);
    }
  };

  useFocusEffect(
    React.useCallback(() => {
      const handler = () => {
        navigation.goBack();
        return true;
      };

      const sub = BackHandler.addEventListener('hardwareBackPress', handler);
      return () => sub.remove();
    }, [navigation]),
  );

  const grandTotal = Number(
    selectedItems
      .filter(item => Number(item.quantity) > 0)
      .reduce(
        (sum, item) =>
          sum + parseFloat(item.total || item.price * item.quantity),
        0,
      )
      .toFixed(2),
  );

  const deptNameMap = {
    3: 'Dairy Dept',
    6: 'Bakery Dept',
    8: 'Sumangal',
    16: 'Audhyogik',
  };

  const deptCodes = [3, 6, 8, 16];

  const deptSummaryMap = selectedItems
    .filter(item => Number(item.quantity) > 0)
    .reduce((summary, item) => {
      const rawDept =
        item.deptCode || item.DeptCode || item.department || item.dept || 0;
      const deptCode = Number(rawDept) || 0;

      console.log('🔎 Processing item for dept summary:', {
        itemName: item.ItemNameEnglish,
        rawDeptField: rawDept,
        deptCode: deptCode,
        isIncluded: deptCodes.includes(deptCode),
      });

      // only include expected departments in this summary (3,6,8,16). Other codes are ignored to avoid "Dept 3" in popup.
      if (!deptCodes.includes(deptCode)) return summary;

      const itemCount = Number(item.quantity) || 0;
      const itemTotal = Number(item.total || item.price * item.quantity) || 0;

      if (!summary[deptCode]) {
        summary[deptCode] = { itemCount: 0, orderTotal: 0 };
      }

      summary[deptCode].itemCount += itemCount;
      summary[deptCode].orderTotal += itemTotal;

      console.log('✅ Item included in dept:', {
        deptCode,
        itemCount,
        itemTotal,
      });

      return summary;
    }, {});

  const departmentSummaryList = deptCodes.map(code => ({
    deptCode: code,
    name: deptNameMap[code],
    itemCount: deptSummaryMap[code]?.itemCount || 0,
    orderTotal: deptSummaryMap[code]?.orderTotal || 0,
  }));

  // DEBUG: Log department summary
  useEffect(() => {
    console.log('📊 CHECKOUT DEBUG:', {
      selectedItemsLength: selectedItems.length,
      selectedItemsDepts: selectedItems.map(i => ({
        name: i.ItemNameEnglish,
        deptCode: i.deptCode || i.DeptCode || 'undefined',
        quantity: i.quantity,
      })),
      deptSummaryMap,
      departmentSummaryList,
    });
  }, [selectedItems]);
  const departmentSummaryGrandTotal = departmentSummaryList.reduce(
    (s, dep) => s + dep.orderTotal,
    0,
  );
  const departmentSummaryGrandItems = departmentSummaryList.reduce(
    (s, dep) => s + dep.itemCount,
    0,
  );

  const isToday = dateStr => {
    const d = new Date(dateStr);
    const t = new Date();
    return (
      d.getFullYear() === t.getFullYear() &&
      d.getMonth() === t.getMonth() &&
      d.getDate() === t.getDate()
    );
  };

  const createOrSkipOrder = async (
    newItems,
    finalAgent,
    finalDept,
    finalRoute,
    token,
  ) => {
    try {
      setLoading(true);

      const res = await axios.get(`${BASE_URL}/api/orders`, {
        headers: { Authorization: `Bearer ${token}` },
        params: { agentCode: finalAgent },
      });

      const orders = res.data.data || [];

      const todayOrder = orders.find(o => {
        const date = o.createdAt || o.orderDate;
        return date && isToday(date);
      });

      if (todayOrder) {
        const oldItems = todayOrder.itemInfo || todayOrder.items || [];

        const isExactDuplicate = newItems.every(newItem => {
          return oldItems.some(
            oldItem =>
              String(oldItem.itemCode) === String(newItem.itemCode) &&
              Number(oldItem.quantity) === Number(newItem.quantity),
          );
        });

        if (isExactDuplicate) {
          setLoading(false);
          setOrderProcessing(false);

          Alert.alert(
            '⚠️ ऑर्डर आधीच केलेली आहे',
            'हा आयटम आज त्याच प्रमाणात आधीच ऑर्डर झाला आहे.\n\n👉 नवीन ऑर्डरसाठी कृपया प्रमाण वाढवा किंवा कमी करा.',
          );

          return;
        }

        const markedQtyChanges = newItems
          .map(newItem => {
            const matched = oldItems.find(
              oldItem => String(oldItem.itemCode) === String(newItem.itemCode),
            );
            if (!matched) return null;

            const oldQty = Number(matched.quantity || 0);
            const newQty = Number(newItem.quantity || 0);

            if (oldQty !== newQty) {
              return {
                name:
                  newItem.itemName ||
                  newItem.ItemNameEnglish ||
                  newItem.itemCode,
                oldQty,
                newQty,
              };
            }
            return null;
          })
          .filter(Boolean);

        if (markedQtyChanges.length > 0) {
          setQtyChangeModal({
            items: markedQtyChanges,
            newItems,
            finalAgent,
            finalDept,
            finalRoute,
            token,
          });
          return;
        }
      }

      await createNewOrder(newItems, finalAgent, finalDept, finalRoute, token);
    } catch (err) {
      console.log('ERROR:', err);
      setLoading(false);
      setOrderProcessing(false);
    }
  };

  const checkPendingOrder = async (
    newItems,
    finalAgent,
    finalDept,
    finalRoute,
    token,
  ) => {
    try {
      console.log('========== CHECK PENDING ORDER START ==========');

      const res = await axios.get(`${BASE_URL}/api/orders`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        params: { agentCode: finalAgent },
      });

      const orders = res.data.data || [];

      const normalizedOrders = orders.map(o => ({
        ...o,
        status: (o.status || '').toLowerCase(),
      }));

      const pendingOrders = normalizedOrders.filter(
        o => o.status === 'pending',
      );

      if (!pendingOrders.length) {
        console.log('❌ NO PENDING ORDERS → CREATE NEW ORDER');
        return createNewOrder(
          newItems,
          finalAgent,
          finalDept,
          finalRoute,
          token,
        );
      }

      const todayOrder = pendingOrders.find(o => {
        const date = o.createdAt || o.created_at || o.orderDate || o.date;
        return date && isToday(date);
      });

      if (!todayOrder) {
        console.log('❌ NO TODAY ORDER');
        return createNewOrder(
          newItems,
          finalAgent,
          finalDept,
          finalRoute,
          token,
        );
      }

      const oldItems = todayOrder.itemInfo || todayOrder.items || [];

      const oldCodes = oldItems.map(i =>
        String(i.itemCode || i.ItemCode || i.item_code),
      );

      const mergeItems = [];
      const newOrderItems = [];

      newItems.forEach(n => {
        if (oldCodes.includes(String(n.itemCode))) {
          mergeItems.push(n);
        } else {
          newOrderItems.push(n);
        }
      });

      console.log('MERGE ITEMS:', mergeItems);
      console.log('NEW ORDER ITEMS:', newOrderItems);

      if (mergeItems.length === 0) {
        return createNewOrder(
          newItems,
          finalAgent,
          finalDept,
          finalRoute,
          token,
        );
      }

      Alert.alert(
        'सूचना',
        'आजच्या ऑर्डरमध्ये काही आयटम आधीच आहेत.\nमर्ज करायचे का?',
        [
          {
            text: 'Cancel',
            style: 'cancel',
            onPress: () => {
              setLoading(false);
              setOrderProcessing(false);
            },
          },
          {
            text: 'New Order',
            onPress: async () => {
              await createNewOrder(
                newItems,
                finalAgent,
                finalDept,
                finalRoute,
                token,
              );
            },
          },
          {
            text: 'Merge',
            onPress: async () => {
              if (mergeItems.length > 0) {
                await mergePendingOrder(
                  todayOrder,
                  mergeItems,
                  finalAgent,
                  finalDept,
                  finalRoute,
                  token,
                );
              }

              if (newOrderItems.length > 0) {
                await createNewOrder(
                  newOrderItems,
                  finalAgent,
                  finalDept,
                  finalRoute,
                  token,
                );
              }
            },
          },
        ],
      );
    } catch (err) {
      console.log('❌ PENDING ORDER CHECK ERROR:', err);
      createNewOrder(newItems, finalAgent, finalDept, finalRoute, token);
    }
  };
  const handleFinalOrder = async () => {
    if (orderProcessing) {
      console.log('⏳ Order already in progress, skipping additional submit');
      return;
    }

    try {
      setOrderProcessing(true);
      setLoading(true);

      console.log('===== CHECKOUT DEBUG START =====');

      const savedAgent = await AsyncStorage.getItem('saved_agent_code');
      const legacyAgent = await AsyncStorage.getItem('agentCode');
      const storedAgent = savedAgent ?? legacyAgent;

      if (legacyAgent && !savedAgent) {
        try {
          await AsyncStorage.setItem('saved_agent_code', legacyAgent);
        } catch (e) {
          console.log('Failed to migrate legacy agent key in order handler', e);
        }
      }

      const storedDept = await AsyncStorage.getItem('deptCode');
      const agentDataStr = await AsyncStorage.getItem('agentData');

      let storedRoute = null;

      if (agentDataStr) {
        const agentData = JSON.parse(agentDataStr);

        storedRoute = agentData.SalesRouteCode;
      }
      const token = await AsyncStorage.getItem('jwt_token');

      console.log('AsyncStorage Values:', {
        storedAgent,
        savedAgent,
        legacyAgent,
        storedDept,
        storedRoute,
        token,
      });
      console.log('State Values:', { agentCode, deptCode, salesRouteCode });
      console.log('Navigation Params:', { navAgent, navDept });

      const finalAgent = parseInt(agentCode ?? navAgent ?? storedAgent, 10);
      const finalDept = parseInt(deptCode ?? navDept ?? storedDept, 10);
      const finalRoute = parseInt(salesRouteCode ?? storedRoute, 10);

      console.log('Final Converted Values:', {
        finalAgent,
        finalDept,
        finalRoute,
      });

      if (isNaN(finalAgent) || finalAgent <= 0) {
        console.log('❌ Agent Code Problem:', finalAgent);
        setLoading(false);
        return Alert.alert('Error', 'Agent code missing or invalid');
      }

      let deptValid = !(isNaN(finalDept) || finalDept <= 0);

      if (isNaN(finalRoute) || finalRoute <= 0) {
        console.log('❌ Route Code Problem:', finalRoute);
        setLoading(false);
        return Alert.alert('Error', 'Route code missing or invalid');
      }

      if (!token) {
        console.log('❌ Token Missing');
        setLoading(false);
        return Alert.alert('Error', 'Authentication token missing');
      }

      console.log('✅ All Required Data Valid');

      let newItems = selectedItems
        .filter(i => Number(i.quantity) > 0)
        .map(i => ({
          itemCode:
            i.ItemCode?.toString() ||
            i.itemCode?.toString() ||
            i.Item_Code?.toString(),
          itemName: i.ItemNameEnglish || i.ItemName,
          quantity: Number(i.quantity),
          price: Number(i.price),
          totalPrice: Number(i.price) * Number(i.quantity),
          deptCode: finalDept,
          acceptedQuantity: Number(i.quantity),
          status: 'Accepted',
        }));

      const itemsWithoutDept = newItems.filter(
        i => !i.deptCode || i.deptCode <= 0,
      );

      if (itemsWithoutDept.length > 0) {
        console.log('⚠️ Missing DeptCode → Fetching from API');

        newItems = await fetchDeptCodes(newItems, token);
      }

      console.log('Prepared Order Items:', newItems);

      await createOrSkipOrder(
        newItems,
        finalAgent,
        finalDept,
        finalRoute,
        token,
      );

      console.log('===== CHECKOUT SUCCESS =====');
    } catch (err) {
      console.log('🔥 HANDLE FINAL ORDER ERROR:', err);
      setLoading(false);
      setOrderProcessing(false);
    }
  };

  const createNewOrder = async (
    itemsList,
    finalAgent,
    finalDept,
    finalRoute,
    token,
  ) => {
    try {
      const total = itemsList.reduce(
        (sum, i) => sum + Number(i.totalPrice || 0),
        0,
      );

      const payload = {
        agentCode: finalAgent,
        route: finalRoute,
        routeCode: finalRoute,
        items: itemsList,
        itemInfo: itemsList,
        TotalOrder: total,
        status: 'Pending',
      };

      await axios.post(`${BASE_URL}/api/orders`, payload, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      dispatch(clearCart());
      setLoading(false);
      setOrderProcessing(false);
      setCurrentOrderId(null);

      Alert.alert('Success ✓', 'Order placed successfully.', [
        {
          text: 'OK',
          onPress: () =>
            navigation.navigate('home', {
              agentCode: finalAgent,
              deptCode: finalDept,
            }),
        },
      ]);
    } catch (err) {
      setLoading(false);
      setOrderProcessing(false);
      setCurrentOrderId(null);

      // Check if this is a route closure error
      const errorResponse = err?.response?.data;
      if (errorResponse?.warning && errorResponse?.routeDetails) {
        const { routeName, appStartTime, appEndTime, currentTime } =
          errorResponse.routeDetails;
        const detailedMessage = `${routeName}\n\nRoute Hours: ${appStartTime} - ${appEndTime}\nCurrent Time: ${currentTime}\n\nThis route is currently closed. Please try again during operating hours.`;
        Alert.alert('Route Closed', detailedMessage);
      } else {
        Alert.alert(
          'Order Failed',
          errorResponse?.message || 'Failed to place order. Please try again.',
        );
      }
    }
  };

  const mergePendingOrder = async (
    pendingOrder,
    newItems,
    finalAgent,
    finalDept,
    finalRoute,
    token,
  ) => {
    try {
      setLoading(true);

      const status = (pendingOrder.status || '').toLowerCase();

      console.log('ORDER STATUS:', status);

      // 🔴 ONLY MERGE IF STATUS IS PENDING
      if (status !== 'pending') {
        console.log('❌ ORDER NOT PENDING → CREATE NEW ORDER');

        setLoading(false);

        return createNewOrder(
          newItems,
          finalAgent,
          finalDept,
          finalRoute,
          token,
        );
      }

      console.log('✅ ORDER IS PENDING → MERGING');

      const oldItems = pendingOrder.itemInfo || pendingOrder.items || [];
      const mergedMap = new Map();

      oldItems.forEach(o => mergedMap.set(String(o.itemCode || o.ItemCode), o));

      newItems.forEach(n => {
        const key = String(n.itemCode);

        if (mergedMap.has(key)) {
          const old = mergedMap.get(key);

          const updatedQty =
            Number(old.quantity || 0) + Number(n.quantity || 0);

          mergedMap.set(key, {
            ...old,
            quantity: updatedQty,
            acceptedQuantity: updatedQty,
            price: Number(n.price),
            totalPrice: Number(n.price) * updatedQty,
          });
        } else {
          mergedMap.set(key, n);
        }
      });

      const updatedItems = [...mergedMap.values()];

      const mergedTotal = updatedItems.reduce(
        (sum, it) => sum + Number(it.totalPrice || 0),
        0,
      );

      await axios.put(
        `${BASE_URL}/api/orders/${pendingOrder._id}`,
        {
          agentCode: finalAgent,
          deptCode: finalDept,
          route: finalRoute,
          routeCode: finalRoute,
          items: updatedItems,
          itemInfo: updatedItems,
          TotalOrder: mergedTotal,
          status: 'Pending',
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        },
      );

      dispatch(clearCart());
      setLoading(false);
      setOrderProcessing(false);

      Alert.alert('Success', 'Order merged successfully.', [
        {
          text: 'OK',
          onPress: () =>
            navigation.navigate('home', {
              agentCode: finalAgent,
              deptCode: finalDept,
            }),
        },
      ]);
    } catch (err) {
      setLoading(false);
      setOrderProcessing(false);
      console.log('MERGE ERROR:', err);

      // Check if this is a route closure error
      const errorResponse = err?.response?.data;
      if (errorResponse?.warning && errorResponse?.routeDetails) {
        const { routeName, appStartTime, appEndTime, currentTime } =
          errorResponse.routeDetails;
        const detailedMessage = `${routeName}\n\nRoute Hours: ${appStartTime} - ${appEndTime}\nCurrent Time: ${currentTime}\n\nThis route is currently closed. Please try again during operating hours.`;
        Alert.alert('Route Closed', detailedMessage);
      } else {
        Alert.alert('Error', errorResponse?.message || 'Merge failed.');
      }
    }
  };

  const handleSaveTemplate = async () => {
    if (!templateName.trim()) {
      Alert.alert('Error', 'Template name cannot be empty');
      return;
    }

    if (!agentCode || !jwtToken) {
      Alert.alert('Error', 'Authentication missing');
      return;
    }

    try {
      const trimmedName = templateName.trim();

      const finalTemplateType = trimmedName.toLowerCase().includes('add')
        ? 'add on'
        : 'template';

      const itemsForTemplate = selectedItems
        .filter(i => Number(i.quantity) > 0)
        .map(i => ({
          itemCode:
            i.ItemCode?.toString() ||
            i.itemCode?.toString() ||
            i.Item_Code?.toString() ||
            '',

          itemName: i.ItemNameEnglish || i.ItemName || '',

          itemNameEnglish: i.ItemNameEnglish || i.ItemName || '',

          itemNameMarathi:
            i.ItemNameMarathi ||
            i.MarathiName ||
            i.itemName_mr ||
            i.localName ||
            i.ItemNameLocal ||
            '',

          quantity: Number(i.quantity) || 0,
          price: Number(i.price) || 0,

          deptCode:
            Number(i.deptCode || i.DeptCode || i.department || i.dept) ||
            getDeptCodeFromItem(
              i,
              i.CatCode || i.ItemCategoryCode,
              i.ItemNameEnglish || i.ItemName,
            ) ||
            Number(deptCode) ||
            0,
        }));

      console.log('TEMPLATE ITEMS:', itemsForTemplate);

      const existing = templates.find(
        t =>
          (t.templateName || '').toLowerCase().trim() ===
          trimmedName.toLowerCase(),
      );

      if (!existing) {
        const payload = {
          agentCode: Number(agentCode),
          deptCode: Number(deptCode),
          templateName: trimmedName,
          templateType: finalTemplateType,
          items: itemsForTemplate,
          itemInfo: itemsForTemplate,
        };

        console.log('CREATE TEMPLATE PAYLOAD:', payload);

        const res = await axios.post(
          `${BASE_URL}/api/templates`,
          payload,
          authHeader,
        );

        console.log('TEMPLATE CREATED SUCCESS:', res.data);
      }

      /* ==============================
        UPDATE EXISTING TEMPLATE
    ============================== */

      if (existing && existing._id) {
        const oldItems = Array.isArray(existing.items) ? existing.items : [];

        const mergedMap = new Map();

        oldItems.forEach(i => {
          mergedMap.set(String(i.itemCode), { ...i });
        });

        itemsForTemplate.forEach(i => {
          const key = String(i.itemCode);

          if (mergedMap.has(key)) {
            const prev = mergedMap.get(key);

            const updatedQty =
              Number(prev.quantity || 0) + Number(i.quantity || 0);

            mergedMap.set(key, {
              ...prev,
              quantity: updatedQty,
              price: i.price,
            });
          } else {
            mergedMap.set(key, i);
          }
        });

        const mergedItems = Array.from(mergedMap.values());

        const payload = {
          agentCode: Number(agentCode),
          deptCode: Number(deptCode),
          templateName: trimmedName,
          templateType: finalTemplateType,
          items: mergedItems,
        };

        console.log('UPDATE TEMPLATE PAYLOAD:', payload);

        const res = await axios.put(
          `${BASE_URL}/api/templates/${existing._id}`,
          payload,
          authHeader,
        );

        console.log('TEMPLATE UPDATED SUCCESS:', res.data);
      }

      await fetchTemplates(agentCode);

      setShowTemplatePopup(false);
      setTemplateName('');
      setSelectedTemplateId(null);
      setShowSuggestions(false);
      setFilteredTemplates([]);

      dispatch(clearCart());

      Alert.alert('Success ✓', 'Template saved successfully', [
        {
          text: 'OK',
          onPress: () => navigation.navigate('TemplateScreen'),
        },
      ]);
    } catch (err) {
      console.log(
        '❌ TEMPLATE SAVE ERROR:',
        err?.response?.data || err.message,
      );

      Alert.alert(
        'Template Error',
        err?.response?.data?.message || 'Failed to save template',
      );
    }
  };

  // if deptcode is missing of Items, fetch and update before placing order

  const fetchDeptCodes = async (items, token) => {
    try {
      setDeptLoading(true);

      const itemCodes = items
        .filter(i => !i.deptCode || i.deptCode <= 0)
        .map(i => Number(i.itemCode));

      const res = await axios.post(
        `${BASE_URL}/api/agent/items/deptcodes`,
        { itemCodes },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        },
      );

      const deptMap = {};
      (res.data?.data || []).forEach(d => {
        deptMap[String(d.ItemCode)] = d.DeptCode;
      });

      const updatedItems = items.map(i => ({
        ...i,
        deptCode: deptMap[String(i.itemCode)] || i.deptCode || 0,
      }));

      setDeptLoading(false);

      return updatedItems;
    } catch (err) {
      setDeptLoading(false);
      console.log('DEPT FETCH ERROR:', err);
      return items;
    }
  };

  const [expandedDept, setExpandedDept] = useState(null);

  const groupedItems = selectedItems
    .filter(item => Number(item.quantity) > 0)
    .reduce((acc, item) => {
      const dept = item.deptCode || item.DeptCode || item.department || 0;

      if (!acc[dept]) acc[dept] = [];
      acc[dept].push(item);

      return acc;
    }, {});

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar backgroundColor="#007AFF" barStyle="light-content" />

      <TouchableOpacity
        style={styles.backButton}
        onPress={() => navigation.goBack()}
      >
        <Ionicons name="arrow-back" size={responsiveFont(22)} color="#007AFF" />
      </TouchableOpacity>

      <View style={styles.header}>
        <Text style={styles.headerTitle}>Checkout</Text>
        <Text allowFontScaling={false} style={styles.headerSubtitle}>
          {selectedItems.length} item{selectedItems.length > 1 ? 's' : ''}
        </Text>
        <View style={styles.headerLine} />
      </View>

      <View style={styles.buildRow}>
        <Text style={styles.buildLabel}>Bill Type :</Text>
        <View style={styles.buildPill}>
          <Text style={styles.buildPillText}>{bankType || 'Unknown'}</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {Object.keys(groupedItems).map((dept, index) => {
          const items = groupedItems[dept];
          const isOpen = expandedDept === dept;

          return (
            <View key={index} style={styles.deptCard}>
              {/* HEADER */}
              <TouchableOpacity
                style={styles.deptHeader}
                onPress={() => setExpandedDept(isOpen ? null : dept)}
              >
                <Text style={styles.deptTitle}>
                  {deptNameMap[dept] || `Dept ${dept}`}
                </Text>

                <Ionicons
                  name={isOpen ? 'chevron-up' : 'chevron-down'}
                  size={20}
                  color="#007AFF"
                />
              </TouchableOpacity>

              {/* ITEMS */}
              {isOpen &&
                items.map((item, idx) => {
                  const itemCode =
                    item.itemCode?.toString()?.trim() ||
                    item.ItemCode?.toString()?.trim() ||
                    item.Item_Code?.toString()?.trim() ||
                    'N/A';

                  return (
                    <View key={idx} style={styles.itemRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.itemName}>
                          {item.ItemNameEnglish}
                        </Text>
                        <Text style={styles.itemCode}>
                          ₹{(item.price * item.quantity).toFixed(2)}
                        </Text>
                        <Text style={styles.qty}>
                          Qty: {item.quantity} × ₹{item.price}
                        </Text>
                      </View>

                      <View style={{ alignItems: 'flex-end' }}>
                        <Text style={styles.itemCode}>Code: {itemCode}</Text>
                      </View>
                    </View>
                  );
                })}
            </View>
          );
        })}
      </ScrollView>

      <View
        style={[
          styles.footerContainer,
          { paddingBottom: hp(2) + insets.bottom },
        ]}
      >
        <View style={styles.footerInner}>
          <View>
            <Text style={styles.footerLabel}>Grand Total</Text>
            <Text style={styles.footerAmount}>₹ {grandTotal}</Text>
          </View>
          <TouchableOpacity
            disabled={loading || deptLoading}
            style={[styles.footerButton, loading && { opacity: 0.5 }]}
            onPress={() => {
              if (loading) return;
              setShowActionPopup(true);
            }}
          >
            <Text style={styles.footerButtonText}>
              {deptLoading
                ? 'Getting Department Codes...'
                : loading
                ? 'Placing Order...'
                : 'Place Order'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <Modal visible={showActionPopup} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Order Confirmation</Text>
              {/* <TouchableOpacity
                style={styles.modalCloseButton}
                onPress={() => setShowActionPopup(false)}
              >
                <Ionicons name="close" size={20} color="#333" />
              </TouchableOpacity> */}
            </View>

            <View style={styles.deptPopupSummary}>
              {departmentSummaryList.map((dep, idx) => (
                <View key={`popup-dept-${idx}`} style={styles.confirmRow}>
                  <Text style={styles.confirmName}>{dep.name}</Text>
                  <Text style={styles.confirmItems}>{dep.itemCount} items</Text>
                  <Text style={styles.confirmAmount}>
                    ₹{dep.orderTotal.toFixed(2)}
                  </Text>
                </View>
              ))}

              <View style={styles.confirmRowTotal}>
                <Text style={styles.confirmTotalLabel}>Grand Total</Text>
                <Text style={styles.confirmTotalValue}>
                  ₹{departmentSummaryGrandTotal.toFixed(2)}
                </Text>
              </View>
            </View>

            <View style={styles.actionButtonRow}>
              {!hasTemplateItem && (
                <TouchableOpacity
                  style={[styles.actionButton, styles.templateButton]}
                  onPress={() => {
                    setShowActionPopup(false);
                    setShowTemplatePopup(true);
                  }}
                >
                  <View style={styles.actionButtonContent}>
                    <Ionicons name="document-outline" size={18} color="#fff" />
                    <Text style={styles.actionButtonText}>Create Template</Text>
                  </View>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                style={[
                  styles.actionButton,
                  styles.placeButton,
                  (loading || orderProcessing) && styles.disabledButton,
                ]}
                disabled={loading || orderProcessing}
                onPress={() => {
                  if (loading || orderProcessing) return;

                  const orderId = `order_${Date.now()}_${Math.random()
                    .toString(36)
                    .substr(2, 9)}`;
                  setCurrentOrderId(orderId);
                  setOrderProcessing(true);
                  setLoading(true);
                  setShowActionPopup(false);
                  handleFinalOrder(orderId);
                }}
              >
                <View style={styles.actionButtonContent}>
                  <Ionicons name="cart-outline" size={18} color="#fff" />
                  <Text style={styles.actionButtonText}>Place Order</Text>
                </View>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              onPress={() => setShowActionPopup(false)}
              style={styles.cancelButton}
            >
              <View style={styles.cancelButtonContent}>
                <Ionicons name="close-outline" size={18} color="#333" />
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Quantity change popup (custom styled) */}
      <Modal visible={!!qtyChangeModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>प्रमाण बदलले आहे</Text>

            <View style={styles.tableContainer}>
              {/* Header */}
              <View style={[styles.tableRow, styles.tableHeader]}>
                <Text style={[styles.tableCell, styles.headerText]}>
                  वस्तू नाव
                </Text>
                <Text style={[styles.tableCell, styles.headerText]}>
                  आधीचे प्रमाण
                </Text>
              </View>

              {/* Data */}
              {qtyChangeModal?.items?.map((item, idx) => (
                <View key={idx} style={styles.tableRow}>
                  <Text style={styles.tableCell} numberOfLines={2}>
                    {item.name}
                  </Text>
                  <Text style={[styles.tableCell, styles.qtyText]}>
                    {item.oldQty}
                  </Text>
                </View>
              ))}
            </View>
            <Text style={styles.qtyChangeHint}>
              नवीन प्रमाणासह ऑर्डर करायची का?
            </Text>

            <View style={styles.buttonRow}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => {
                  setQtyChangeModal(null);
                  setLoading(false);
                  setOrderProcessing(false);
                }}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.continueBtn}
                onPress={async () => {
                  if (!qtyChangeModal) return;
                  await createNewOrder(
                    qtyChangeModal.newItems,
                    qtyChangeModal.finalAgent,
                    qtyChangeModal.finalDept,
                    qtyChangeModal.finalRoute,
                    qtyChangeModal.token,
                  );
                  setQtyChangeModal(null);
                }}
              >
                <Text style={styles.continueText}>Continue</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Template Popup */}
      <Modal visible={showTemplatePopup} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Save Template</Text>

            <TextInput
              placeholder="Template Name"
              placeholderTextColor="#888"
              value={templateName}
              onChangeText={txt => {
                setTemplateName(txt);
                setSelectedTemplateId(null);

                if (!txt.trim()) {
                  setShowSuggestions(false);
                  setFilteredTemplates([]);
                  return;
                }

                const lower = txt.toLowerCase();
                const filtered = templates.filter(t =>
                  (t.templateName || t.name || '')
                    .toLowerCase()
                    .includes(lower),
                );

                setFilteredTemplates(filtered);
                setShowSuggestions(filtered.length > 0);
              }}
              style={styles.inputField}
            />

            {showSuggestions && filteredTemplates.length > 0 && (
              <View style={styles.suggestionBox}>
                <ScrollView keyboardShouldPersistTaps="handled">
                  {filteredTemplates.map((t, i) => {
                    const id = t._id || i.toString();
                    const selected = selectedTemplateId === id;

                    const typeLabel = (t.templateType || '').includes('add')
                      ? 'Add On'
                      : 'Popular';

                    return (
                      <TouchableOpacity
                        key={id}
                        onPress={() => {
                          setTemplateName(t.templateName || t.name || '');
                          setSelectedTemplateId(id);
                          setShowSuggestions(false);
                        }}
                        style={styles.suggestionItem}
                      >
                        <Ionicons
                          name={selected ? 'checkbox' : 'square-outline'}
                          size={18}
                          color={selected ? '#007AFF' : '#aaa'}
                          style={{ marginRight: 6 }}
                        />
                        <Text style={styles.suggestionText}>
                          {t.templateName || t.name} ({typeLabel})
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
            )}

            <TouchableOpacity
              style={styles.modalButton}
              onPress={handleSaveTemplate}
            >
              <Text style={styles.modalButtonText}>Save Template</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                setShowTemplatePopup(false);
                setTemplateName('');
                setSelectedTemplateId(null);
                setShowSuggestions(false);
                setFilteredTemplates([]);
              }}
              style={styles.cancelButton}
            >
              <View style={styles.cancelButtonContent}>
                <Ionicons name="close-outline" size={18} color="#333" />
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

export default CheckoutScreen;

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F4F6F8' },
  backButton: {
    position: 'absolute',
    top: hp(1.5),
    left: wp(4),
    zIndex: 10,
    backgroundColor: '#fff',
    padding: wp(2),
    borderRadius: wp(10),
    marginTop: hp(7),
  },
  header: {
    backgroundColor: '#fff',
    paddingVertical: hp(1.8),
    borderRadius: wp(3),
    elevation: 3,
    marginTop: hp(6),
    marginHorizontal: wp(3),
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: responsiveFont(20),
    fontWeight: '700',
    color: '#007AFF',
  },
  headerSubtitle: {
    fontSize: responsiveFont(13),
    color: '#666',
  },
  headerLine: {
    width: wp(16),
    height: hp(0.45),
    backgroundColor: '#007AFF',
    borderRadius: wp(1),
    marginTop: hp(0.6),
  },
  buildRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    marginHorizontal: wp(3),
    marginTop: hp(1),
    paddingVertical: hp(1),
    paddingHorizontal: wp(3),
    borderRadius: wp(3),
    elevation: 2,
  },
  buildLabel: {
    fontSize: responsiveFont(14),
    fontWeight: '600',
    color: '#555',
    marginRight: wp(2),
  },
  buildPill: {
    backgroundColor: '#007AFF20',
    paddingVertical: hp(0.8),
    paddingHorizontal: wp(4),
    borderRadius: wp(10),
    borderWidth: 1,
    borderColor: '#007AFF90',
  },
  buildPillText: {
    fontSize: responsiveFont(14),
    fontWeight: '700',
    color: '#007AFF',
  },
  scrollContent: {
    paddingHorizontal: wp(3),
    paddingBottom: hp(30),
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: wp(3),
    padding: wp(3),
    marginVertical: hp(0.7),
    elevation: 4,
    borderColor: '#E0E0E0',
    borderWidth: 0.6,
  },
  lineOne: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  itemName: {
    fontSize: responsiveFont(13),
    fontWeight: '700',
    color: '#333',
    flex: 1,
  },
  itemCode: {
    fontSize: responsiveFont(12),
    color: '#007AFF',
  },
  marathiName: {
    fontSize: responsiveFont(13),
    color: '#666',
    marginTop: hp(0.6),
  },
  lineTwo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: hp(0.8),
    flexWrap: 'wrap',
  },
  qty: {
    fontSize: responsiveFont(13),
    color: '#0F4C81',
    flex: 1,
    marginRight: wp(2),
    marginTop: hp(0.3),
    fontWeight: '600',
    backgroundColor: '#E8F1FF',
    paddingHorizontal: wp(2),
    paddingVertical: hp(0.4),
    borderRadius: wp(1),
  },
  qtyText: {
    fontSize: responsiveFont(13),
    color: '#28A745',
    fontWeight: '700',
    textAlign: 'right',
  },
  itemTotal: {
    fontSize: responsiveFont(14),
    fontWeight: '700',
    color: '#28A745',
    minWidth: wp(20),
    textAlign: 'right',
  },
  footerContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#ffffff',
    paddingVertical: hp(2),
    paddingHorizontal: wp(4),
    borderTopLeftRadius: wp(6),
    borderTopRightRadius: wp(6),
    elevation: 25,
  },
  footerInner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  footerLabel: {
    fontSize: responsiveFont(13),
    color: '#666',
    fontWeight: '600',
  },
  footerAmount: {
    fontSize: responsiveFont(20),
    fontWeight: '800',
    color: '#007AFF',
  },
  footerButton: {
    backgroundColor: '#007AFF',
    paddingVertical: hp(1.4),
    paddingHorizontal: wp(6),
    borderRadius: wp(10),
    elevation: 5,
  },
  footerButtonText: {
    color: '#fff',
    fontSize: responsiveFont(15),
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: wp(3),
    padding: wp(4),
    width: '88%',
    alignItems: 'center',
    maxHeight: hp(60),
    minHeight: hp(44),
  },
  modalTitle: {
    fontSize: responsiveFont(20),
    fontWeight: '800',
    color: '#111',
    textAlign: 'center',
  },
  modalHeader: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: hp(1.2),
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
    paddingBottom: hp(1),
  },
  modalCloseButton: {
    position: 'absolute',
    right: 0,
    top: 0,
    height: hp(4),
    width: hp(4),
    justifyContent: 'center',
    alignItems: 'center',
  },
  inputField: {
    width: '100%',
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: responsiveFont(14),
    color: '#000',
    backgroundColor: '#fff',
    marginBottom: hp(1),
  },
  modalButton: {
    backgroundColor: '#007AFF',
    paddingVertical: hp(1.1),
    borderRadius: wp(2),
    width: '100%',
    alignItems: 'center',
    marginVertical: hp(0.6),
  },
  modalButtonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: responsiveFont(18),
  },
  qtyChangeRow: {
    width: '100%',
    marginBottom: hp(1),
  },
  qtyChangeName: {
    fontSize: responsiveFont(14),
    fontWeight: '600',
    color: '#333',
    marginBottom: hp(0.4),
  },
  qtyChangeBox: {
    padding: hp(0.9),
    backgroundColor: '#FFFFFF',
    borderRadius: wp(2),
    borderWidth: 1,
    borderColor: '#D0D5DD',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  qtyChangeText: {
    color: '#1F2A44',
    fontWeight: '700',
    fontSize: responsiveFont(15),
  },
  qtyChangeHint: {
    marginTop: hp(0.8),
    marginBottom: hp(0.8),
    color: '#333',
    fontSize: responsiveFont(14),
  },
  suggestionBox: {
    width: '100%',
    maxHeight: 150,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    marginBottom: hp(1),
  },
  suggestionItem: {
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderBottomWidth: 0.5,
    borderBottomColor: '#eee',
  },
  suggestionText: {
    fontSize: responsiveFont(14),
    color: '#333',
  },
  deptSummaryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: wp(3),
    borderColor: '#007aff',
    borderWidth: 0.7,
    marginHorizontal: wp(3),
    marginTop: hp(1),
    padding: wp(3),
    elevation: 2,
  },
  deptSummaryTitle: {
    fontSize: responsiveFont(14),
    fontWeight: '700',
    color: '#007AFF',
    marginBottom: hp(0.8),
  },
  deptSummaryRow: {
    flexDirection: 'column',
    marginBottom: hp(0.5),
  },
  deptSummaryName: {
    fontSize: responsiveFont(13),
    fontWeight: '600',
    color: '#333',
  },
  deptSummaryMeta: {
    fontSize: responsiveFont(12),
    color: '#555',
  },
  deptSummaryFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: hp(1),
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
    paddingTop: hp(0.7),
  },
  deptSummaryTotalLabel: {
    fontSize: responsiveFont(13),
    fontWeight: '700',
    color: '#333',
  },
  deptSummaryTotalValue: {
    fontSize: responsiveFont(13),
    fontWeight: '800',
    color: '#007AFF',
  },
  deptPopupSummary: {
    width: '100%',
    paddingVertical: hp(1.2),
    marginTop: hp(0.5),
  },
  deptPopupRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    paddingVertical: hp(0.2),
  },
  deptPopupName: {
    fontSize: responsiveFont(14),
    fontWeight: '600',
    color: '#333',
  },
  deptPopupValue: {
    fontSize: responsiveFont(14),
    fontWeight: '700',
    color: '#007AFF',
  },
  deptPopupRowTotal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    paddingVertical: hp(0.4),
    borderTopWidth: 1,
    borderTopColor: '#e1e1e1',
    marginTop: hp(1),
  },
  deptPopupTotalName: {
    fontSize: responsiveFont(15),
    fontWeight: '700',
    color: '#000',
  },
  deptPopupTotalValue: {
    fontSize: responsiveFont(15),
    fontWeight: '800',
    color: '#28A745',
  },
  confirmRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    paddingVertical: hp(0.85),
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    alignItems: 'center',
  },
  confirmName: {
    flex: 1.5,
    fontSize: responsiveFont(14),
    fontWeight: '700',
    color: '#333',
  },
  confirmItems: {
    flex: 1,
    fontSize: responsiveFont(14),
    fontWeight: '600',
    color: '#333',
    textAlign: 'center',
  },
  confirmAmount: {
    flex: 1,
    fontSize: responsiveFont(14),
    fontWeight: '700',
    color: '#333',
    textAlign: 'right',
  },
  confirmRowTotal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    paddingVertical: hp(0.8),
    borderTopWidth: 1,
    borderTopColor: '#c7c7c7',
    marginTop: hp(0.6),
  },
  confirmTotalLabel: {
    fontSize: responsiveFont(16),
    fontWeight: '800',
    color: '#0e8b29',
  },
  confirmTotalValue: {
    fontSize: responsiveFont(18),
    fontWeight: '900',
    color: '#0e8b29',
  },
  actionButtonRow: {
    flexDirection: 'row',
    width: '100%',
    justifyContent: 'space-between',
    marginTop: hp(1.5),
    paddingBottom: hp(0.5),
  },
  actionButton: {
    flex: 1,
    borderRadius: wp(2),
    paddingVertical: hp(1.2),
    alignItems: 'center',
    marginHorizontal: wp(0.5),
  },
  templateButton: {
    backgroundColor: '#1f9d84',
  },
  placeButton: {
    backgroundColor: '#28a745',
  },
  disabledButton: {
    backgroundColor: '#ccc',
    opacity: 0.6,
  },
  actionButtonText: {
    color: '#fff',
    fontSize: responsiveFont(15),
    fontWeight: '800',
    marginLeft: wp(1.5),
    paddingVertical: wp(0.1),
    marginVertical: wp(0.1),
  },
  actionButtonContent: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: wp(4),
  },
  cancelButton: {
    marginTop: hp(1.3),
    width: '100%',
    backgroundColor: '#dadada',
    borderRadius: wp(2),
    paddingVertical: hp(1.1),
  },
  cancelButtonContent: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelButtonText: {
    marginLeft: wp(1),
    color: '#333',
    fontSize: responsiveFont(16),
    fontWeight: '700',
  },
  deptCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginVertical: 8,
    elevation: 4,
    overflow: 'hidden',
  },

  deptHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 14,
    backgroundColor: '#007AFF10',
  },

  deptTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#007AFF',
  },

  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 12,
    borderTopWidth: 1,
    borderColor: '#eee',
  },

  itemName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },

  qty: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },

  itemTotal: {
    fontSize: 14,
    fontWeight: '700',
    color: '#28A745',
  },

  tableContainer: {
    width: '100%',
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    overflow: 'hidden',
  },

  tableRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderColor: '#eee',
  },

  tableHeader: {
    backgroundColor: '#f5f7fa',
  },

  tableCell: {
    flex: 1,
    fontSize: 13,
    color: '#333',
  },

  headerText: {
    fontWeight: '800',
    color: '#007AFF',
  },

  qtyText: {
    textAlign: 'right',
    fontWeight: '700',
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 15,
    width: '100%',
  },

  cancelBtn: {
    flex: 1,
    backgroundColor: '#E5E7EB',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginRight: 6,
  },

  continueBtn: {
    flex: 1,
    backgroundColor: '#28A745',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginLeft: 6,
    elevation: 2,
  },

  cancelText: {
    color: '#333',
    fontWeight: '700',
    fontSize: 15,
  },

  continueText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 15,
  },
});
