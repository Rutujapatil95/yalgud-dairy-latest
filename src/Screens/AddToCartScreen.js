import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  SafeAreaView,
  Alert,
  Dimensions,
  StatusBar,
  TextInput,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useDispatch, useSelector } from 'react-redux';
import { clearCart, removeFromCart, updateQty } from '../../redux/cartSlice';
import { useNavigation, useRoute } from '@react-navigation/native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {
  getDeptCodeFromCategory,
  getDeptCodeFromItem,
} from '../utils/dashboardUtils';

const { width, height } = Dimensions.get('window');
const wp = p => (width * p) / 100;
const hp = p => (height * p) / 100;

const headerBackgroundColor = '#4A90E2';
const footerHeight = hp(8);

const AddToCartScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const dispatch = useDispatch();

  const paramAgent = route.params?.agentCode;
  const paramDept = route?.params?.deptCode || null;

  const [agentCode, setAgentCode] = useState(null);
  const [deptCode, setDeptCode] = useState(null);
  const insets = useSafeAreaInsets();
  const [agentType, setAgentType] = useState(0);
  const [codesLoaded, setCodesLoaded] = useState(false); // Track if codes are loaded

  const getRate = item => {
    const agentRate = Number(item?.AgentRate ?? 0);
    const agentRate1 = Number(item?.AgentRate1 ?? 0);
    const defaultRate = Number(item?.Rate ?? 0);

    // AgentType = 1
    if (Number(agentType) === 1) {
      if (agentRate1 > 0) {
        return agentRate1;
      }
      return agentRate > 0 ? agentRate : defaultRate;
    }

    // AgentType = 0
    if (Number(agentType) === 0) {
      return agentRate > 0 ? agentRate : defaultRate;
    }

    return defaultRate;
  };
  useEffect(() => {
    const loadCodes = async () => {
      try {
        let finalAgent = paramAgent;
        let finalDept = paramDept;

        // Log what we received from params
        console.log(
          '📲 AddToCartScreen - paramAgent:',
          paramAgent,
          'paramDept:',
          paramDept,
        );

        if (!finalAgent) {
          finalAgent =
            (await AsyncStorage.getItem('saved_agent_code')) ||
            (await AsyncStorage.getItem('agentCode'));
          console.log('📲 Loaded agent from storage:', finalAgent);
        }

        if (!finalDept) {
          finalDept = await AsyncStorage.getItem('deptCode');
          console.log('📲 Loaded dept from storage:', finalDept);

          // Filter out empty strings
          if (
            finalDept === '' ||
            finalDept === null ||
            finalDept === undefined
          ) {
            finalDept = null;
          }

          // If still no dept, log all stored items for debugging
          if (!finalDept) {
            console.warn('⚠️ deptCode not found in AsyncStorage');
            const allKeys = await AsyncStorage.getAllKeys();
            console.log('📲 Available AsyncStorage keys:', allKeys);

            // Try alternative keys
            const altDept =
              (await AsyncStorage.getItem('DeptCode')) ||
              (await AsyncStorage.getItem('department')) ||
              (await AsyncStorage.getItem('dept'));
            if (altDept && altDept !== '') {
              console.log('📲 Found deptCode in alternative key:', altDept);
              finalDept = altDept;
            }
          }
        }

        const storedAgentType = await AsyncStorage.getItem('AgentType');

        if (storedAgentType !== null) {
          setAgentType(Number(storedAgentType));
        }

        console.log('📲 Final codes before setting:', {
          finalAgent,
          finalDept,
        });

        if (finalAgent) setAgentCode(String(finalAgent));
        if (finalDept) setDeptCode(String(finalDept));

        // Always mark as loaded
        setCodesLoaded(true);
      } catch (err) {
        console.error('❌ Session Load Error:', err);
        setCodesLoaded(true);
      }
    };

    loadCodes();
  }, [paramAgent, paramDept]);

  const cartItemsRaw = useSelector(state => state.cart.items || []);

  // Keep items in the list even if qty is cleared ('' or 0).
  // We'll still only count positive qty towards totals.
  const cartItems = cartItemsRaw.filter(i => {
    const rate = Number(getRate(i) ?? 0);
    return rate > 0;
  });

  const grandTotal = cartItems.reduce(
    (sum, i) => sum + (Number(i.Qty) || 0) * getRate(i),
    0,
  );

  const handlePlaceOrder = async () => {
    console.log('🛒 handlePlaceOrder called');
    console.log(
      '🛒 Current state - agentCode:',
      agentCode,
      'deptCode:',
      deptCode,
    );
    console.log('🛒 Params - paramAgent:', paramAgent, 'paramDept:', paramDept);

    if (cartItems.length === 0) {
      Alert.alert('Empty Cart', 'Please add items before checkout.');
      return;
    }

    // Filter items with quantity > 0
    const validItems = cartItems.filter(i => Number(i.Qty) > 0);

    if (validItems.length === 0) {
      Alert.alert(
        'No Valid Items',
        'Please set quantity greater than 0 for at least one item.',
      );
      return;
    }

    // Ensure agent and dept codes are properly loaded
    let finalAgent = agentCode || paramAgent;
    let finalDept = deptCode || paramDept;

    console.log(
      '🛒 Before storage check - finalAgent:',
      finalAgent,
      'finalDept:',
      finalDept,
    );

    // If still missing, try to fetch from storage one more time
    if (!finalAgent) {
      finalAgent =
        (await AsyncStorage.getItem('saved_agent_code')) ||
        (await AsyncStorage.getItem('agentCode'));
      console.log('🛒 Agent from storage:', finalAgent);
    }

    if (!finalDept) {
      finalDept = await AsyncStorage.getItem('deptCode');

      // Filter out empty strings
      if (finalDept === '' || finalDept === null || finalDept === undefined) {
        finalDept = null;
      }

      // Try alternative keys
      if (!finalDept) {
        finalDept =
          (await AsyncStorage.getItem('DeptCode')) ||
          (await AsyncStorage.getItem('department')) ||
          (await AsyncStorage.getItem('dept'));
        // Filter out empty strings from alternatives too
        if (finalDept === '') finalDept = null;
      }

      console.log('🛒 Dept from storage:', finalDept);
    }

    // If deptCode still missing, try to extract from cart items
    if (!finalDept && validItems.length > 0) {
      const firstItemDept = validItems[0].deptCode || validItems[0].DeptCode;
      if (firstItemDept) {
        finalDept = String(firstItemDept);
        console.log('🛒 Dept extracted from cart item:', finalDept);
      }
    }

    // If deptCode still missing, use default (Dairy = 3)
    if (!finalDept) {
      finalDept = '3'; // Default to Dairy department
      console.warn('⚠️ Using default deptCode:', finalDept);
    }

    // Final validation - only agent code is mandatory
    if (!finalAgent) {
      console.error('❌ Missing agent code');
      Alert.alert(
        'Session Expired',
        'Agent code not found. Please login again.',
        [
          {
            text: 'OK',
            onPress: () => navigation.replace('LoginScreen'),
          },
        ],
        { cancelable: false },
      );
      return;
    }

    console.log(
      '✅ All codes validated - finalAgent:',
      finalAgent,
      'finalDept:',
      finalDept,
    );

    const selectedItems = validItems.map(i => {
      const storedDept = Number(i.deptCode ?? i.DeptCode ?? 0) || 0;

      const itemDeptCode =
        (storedDept && [3, 6, 8, 16].includes(storedDept) && storedDept) ||
        getDeptCodeFromItem(i, null, i.ItemNameEnglish) ||
        finalDept ||
        3;

      console.log('📤 AddToCartScreen item mapping:', {
        itemName: i.ItemNameEnglish,
        storedDept,
        cartItemDeptCode: i.deptCode,
        finalComputedDept: itemDeptCode,
      });

      return {
        ItemCode: i.ItemCode,
        ItemNameEnglish: i.ItemNameEnglish,
        ItemNameMarathi: i.ItemNameMarathi,
        quantity: i.Qty,
        price: getRate(i),
        total: i.Qty * getRate(i),
        deptCode: itemDeptCode,
        fromTemplate: i.fromTemplate === true,
        templateId: i.templateId ?? null,
      };
    });

    console.log('📤 selectedItems ready for checkout:', selectedItems);

    navigation.navigate('CheckoutScreen', {
      selectedItems,
      agentCode: finalAgent,
      deptCode: finalDept,
    });
  };

  const renderItem = ({ item }) => (
    <View style={styles.card}>
      <View style={{ flex: 1 }}>
        <Text style={styles.itemName}>{item.ItemNameEnglish}</Text>
        {item.ItemNameMarathi ? (
          <Text style={styles.itemNameMarathi}>{item.ItemNameMarathi}</Text>
        ) : null}
        <Text style={styles.rate}>₹{getRate(item)}</Text>
      </View>

      <View style={styles.qtyRow}>
        <Text style={styles.qtyLabel}>Qty:</Text>
        <TextInput
          style={styles.qtyUnderlineInput}
          value={item.Qty === '' ? '0' : String(item.Qty)}
          keyboardType="numeric"
          onChangeText={val => {
            const num = Number(val);
            if (!isNaN(num)) {
              dispatch(updateQty({ itemCode: item.ItemCode, qty: num }));
            }
          }}
        />
        <TouchableOpacity
          onPress={() => dispatch(removeFromCart(item.ItemCode))}
        >
          <Ionicons name="trash-outline" size={hp(2.6)} color="#000" />
        </TouchableOpacity>
        3
      </View>
    </View>
  );

  const isCartReallyEmpty = cartItemsRaw.length === 0;

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar
        backgroundColor={headerBackgroundColor}
        barStyle="light-content"
      />

      <View style={styles.headerContainer}>
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={hp(3)} color="#fff" />
          </TouchableOpacity>

          <Text numberOfLines={1} style={styles.headerTitle}>
            Your Cart
          </Text>

          <TouchableOpacity onPress={() => dispatch(clearCart())}>
            <Text numberOfLines={1} style={styles.startFreshText}>
              Clear cart
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {isCartReallyEmpty ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="cart-outline" size={hp(12)} color="#bbb" />
          <Text style={styles.emptyText}>Your cart is empty!</Text>
        </View>
      ) : (
        <FlatList
          data={cartItems}
          renderItem={renderItem}
          keyExtractor={(item, index) => (item.ItemCode ?? index).toString()}
          contentContainerStyle={{
            padding: wp(4),
            paddingBottom: hp(20),
            flexGrow: 1,
          }}
        />
      )}

      {cartItems.length > 0 && (
        <View style={styles.checkoutBar}>
          <View>
            <Text style={styles.totalLabel}>Grand Total</Text>
            <Text style={styles.totalValue}>₹{grandTotal.toFixed(2)}</Text>
          </View>

          <TouchableOpacity
            style={[
              styles.placeBtn,
              !codesLoaded && styles.placeButtonDisabled,
            ]}
            onPress={handlePlaceOrder}
            disabled={!codesLoaded}
          >
            <Ionicons name="checkmark-circle" size={hp(3)} color="#fff" />
            <Text style={styles.placeText}>
              {codesLoaded ? 'Checkout' : 'Loading...'}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      <View
        style={[
          styles.footer,
          {
            paddingBottom: Math.max(insets.bottom, 4),
          },
        ]}
      >
        {[
          { label: 'Home', icon: 'home', screen: 'home' },
          { label: 'History', icon: 'time', screen: 'HistoryScreen' },
          {
            label: 'Quick Search',
            icon: 'search',
            screen: 'SearchItemsScreen',
          },
          { label: 'Template', icon: 'albums', screen: 'TemplateScreen' },
          { label: 'Profile', icon: 'person', screen: 'ProfileScreen' },
        ].map(({ label, icon, screen }) => (
          <TouchableOpacity
            key={label}
            style={styles.navButton}
            onPress={() =>
              navigation.navigate(screen, {
                agentCode: agentCode || '0',
                deptCode: deptCode || '0',
              })
            }
          >
            <Ionicons name={icon} size={20} color="#fff" />
            <Text style={styles.navText}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </SafeAreaView>
  );
};

export default AddToCartScreen;
const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#fff',
    justifyContent: 'space-between',
  },

  headerContainer: {
    backgroundColor: headerBackgroundColor,
    paddingVertical: hp(2),
    paddingHorizontal: wp(5),
    elevation: 4,
    marginTop: 44,
  },

  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: hp(2.3),
    color: '#fff',
    fontWeight: '700',
  },

  startFreshText: {
    color: '#fff',
    fontSize: hp(1.6),
    marginLeft: wp(2),
  },

  card: {
    flexDirection: 'row',
    padding: wp(3),
    backgroundColor: '#fff',
    borderRadius: 12,
    elevation: 3,
    marginBottom: hp(1.5),
    alignItems: 'center',
  },

  itemName: {
    fontSize: hp(1.6),
    fontWeight: '700',
  },

  itemNameMarathi: {
    fontSize: hp(1.6),
    color: '#666',
  },

  rate: {
    marginTop: hp(0.5),
    fontSize: hp(1.8),
  },

  qtyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2),
  },

  qtyLabel: {
    fontSize: hp(1.6),
    fontWeight: '700',
  },

  qtyUnderlineInput: {
    width: wp(10),
    textAlign: 'center',
    borderBottomWidth: 2,
  },

  checkoutBar: {
    position: 'absolute',
    bottom: footerHeight,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    padding: wp(3),
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  placeBtn: {
    flexDirection: 'row',
    backgroundColor: '#4A90E2',
    paddingVertical: hp(1),
    paddingHorizontal: wp(4),
    borderRadius: 10,
    alignItems: 'center',
  },

  placeButtonDisabled: {
    backgroundColor: '#CCCCCC',
    opacity: 0.6,
  },

  placeText: {
    color: '#fff',
    marginLeft: wp(1),
  },

  footer: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    backgroundColor: '#2380FB',
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  navButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navText: {
    color: '#fff',
    fontSize: 11,
    marginTop: 3,
    textAlign: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: hp(8), // prevents overlap with footer
  },
});
