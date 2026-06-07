import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Keyboard,
  StatusBar,
  Alert,
  Modal,
  SafeAreaView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useDispatch, useSelector } from 'react-redux';
import { addToCart } from '../../redux/cartSlice';
import {
  addToArchive,
  removeFromArchive,
  clearArchive,
} from '../../redux/archiveSlice';
import { BASE_URL } from '@env';
import { getDeptCodeFromCategory } from '../utils/dashboardUtils';
import { useFocusEffect } from '@react-navigation/native';

const SEARCH_URL = `${BASE_URL}/api/items/search`;

const HEADER_COLOR = '#4A90E2';

export default function SearchItemsScreen({ navigation }) {
  const dispatch = useDispatch();
  const archiveItems = useSelector(state => state.archive.items);
  const cartItems = useSelector(state => state.cart.items || []);

  const [searchText, setSearchText] = useState('');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  const [token, setToken] = useState(null);
  const [agentType, setAgentType] = useState(0);
  const [entryNo, setEntryNo] = useState(1);
  const [previewVisible, setPreviewVisible] = useState(false);
  const [DeptCode, setDeptCode] = useState(null);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    const loadSettings = async () => {
      const jwt = await AsyncStorage.getItem('jwt_token');
      const type = await AsyncStorage.getItem('AgentType');
      const entry = await AsyncStorage.getItem('EntryNo');

      if (jwt) setToken(jwt);
      if (type) setAgentType(Number(type));
      if (entry) setEntryNo(Number(entry));

      console.log('Loaded Codes:', storedDept);
    };
    loadSettings();
  }, []);
  useEffect(() => {
    setItems(prev =>
      prev.map(item => ({
        ...item,
        checked: archiveItems.some(arch => arch.ItemCode === item.ItemCode),
      })),
    );
  }, [archiveItems]);
  useFocusEffect(
    useCallback(() => {
      console.log('Screen refreshed');

      // ✅ CRITICAL: Clear old cached items to prevent deleted items from showing
      setItems([]);
      setSearchText('');

      dispatch(clearArchive());

      // Note: Only update items from cart, don't restore old search results
    }, [dispatch]),
  );

  const onSearchPress = async () => {
    Keyboard.dismiss();

    try {
      setLoading(true);

      const params = {};

      const cleanedText = searchText.replace(/\s+/g, '');

      if (cleanedText) {
        if (/^\d+$/.test(cleanedText)) {
          params.ItemCode = cleanedText;
        } else {
          params.ItemNameEnglish = searchText.trim();
        }
      }

      const res = await axios.get(SEARCH_URL, {
        params,
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      console.log('Search response:', res.data.data[0].DeptCode);
      setDeptCode(res.data.data[0].DeptCode);

      const baseItems = res?.data?.data || [];

      const processed = await Promise.all(
        baseItems.map(async item => {
          try {
            const priceRes = await axios.post(
              `${BASE_URL}/api/data/filter?collection=SalesRateChart`,
              { ItemCode: item.ItemCode },
              {
                headers: {
                  Authorization: `Bearer ${token}`,
                  'Content-Type': 'application/json',
                },
              },
            );
            console.log('Price response for', item.ItemCode, priceRes.data);

            const allRows = priceRes?.data?.data || [];

            const row = allRows.find(
              r => Number(r.EntryNo) === Number(entryNo),
            );

            if (!row) {
              console.log(
                `EntryNo ${entryNo} not found for ItemCode ${item.ItemCode}`,
              );
              return null;
            }

            const agentRate = Number(row?.AgentRate) || 0;
            const agentRate1 = Number(row?.AgentRate1) || 0;
            const salesRate = Number(row?.SalesRate) || 0;

            const commission =
              Number(
                row?.Commission ||
                  row?.commission ||
                  row?.COMMISSION ||
                  row?.Comission ||
                  row?.comission,
              ) || 0;

            let finalRate =
              Number(agentType) === 0
                ? agentRate
                : agentRate1 > 0
                ? agentRate1
                : agentRate;

            if (Number(finalRate) <= 0) {
              return null;
            }

            const cartItem = cartItems.find(
              ci => ci.ItemCode === item.ItemCode,
            );

            return {
              ...item,
              AgentRate: agentRate,
              AgentRate1: agentRate1,
              SalesRate: salesRate,
              Commission: commission,
              Rate: finalRate,
              Qty: cartItem ? String(cartItem.Qty) : '0',
              checked: false,
            };
          } catch (err) {
            console.log('Price fetch error:', err);
            return null;
          }
        }),
      );

      const filteredItems = processed.filter(item => item !== null);

      setItems(filteredItems);
    } catch (error) {
      console.log('Search error:', error);
      Alert.alert('Error', 'Search failed');
    } finally {
      setLoading(false);
    }
  };

  const updateQty = (itemCode, value) => {
    let cleaned = value.replace(/[^0-9]/g, '');
    if (cleaned === '') cleaned = '0';

    let newItem = null;
    setItems(prev => {
      const updated = prev.map(it => {
        if (it.ItemCode === itemCode) {
          newItem = { ...it, Qty: cleaned };
          return newItem;
        }
        return it;
      });
      // Dispatch immediately with the new item
      if (newItem) {
        if (Number(cleaned) > 0) {
          dispatch(addToArchive(newItem));
        } else {
          dispatch(removeFromArchive(itemCode));
        }
      }
      return updated;
    });
  };

  const onAddToCartPress = () => {
    if (archiveItems.length === 0) {
      Alert.alert('No Items', 'Please enter quantity first.');
      return;
    }

    // Add all selected items to cart, accumulate
    archiveItems.forEach(it => {
      dispatch(
        addToCart({
          ItemCode: it.ItemCode,
          ItemNameEnglish: it.ItemNameEnglish,
          Qty: Number(it.Qty),
          Rate: it.Rate || 0,
          deptCode:
            it.DeptCode ??
            it.deptCode ??
            getDeptCodeFromCategory(
              it.CatCode || it.ItemCategoryCode,
              it.ItemNameEnglish,
            ) ??
            DeptCode,
        }),
      );
    });

    dispatch(clearArchive());

    setItems(prev =>
      prev.map(item => {
        const added = archiveItems.find(ai => ai.ItemCode === item.ItemCode);
        return {
          ...item,
          Qty: added ? String(added.Qty) : item.Qty,
        };
      }),
    );

    navigation.navigate('AddToCartScreen', { deptCode: DeptCode });
  };

  const renderItem = ({ item }) => {
    const qty = Number(item.Qty) || 0;
    const total =
      qty > 0 ? qty * (Number(item.Rate) || 0) : Number(item.Rate) || 0;

    const isWholesale = Number(agentType) === 1;
    const fallbackToRetail =
      Number(item.AgentRate1) === 0 || Number(item.Commission) === 0;

    const isSelected = qty > 0;

    return (
      <View style={[styles.card, isSelected && styles.selectedCard]}>
        <Text style={styles.name}>{item.ItemNameEnglish}</Text>

        {item.ItemName ? (
          <Text style={styles.marathiName}>{item.ItemName}</Text>
        ) : null}

        <View style={styles.rateRow}>
          {(agentType === 0 || (isWholesale && fallbackToRetail)) && (
            <>
              <Text style={styles.agentRateText}>
                Agent Rate: ₹{(Number(item.SalesRate) || 0).toFixed(2)}
              </Text>

              <Text style={styles.salesRateText}>
                {' | '}Gst Rate: ₹{(Number(item.AgentRate) || 0).toFixed(2)}
              </Text>
            </>
          )}

          {isWholesale && !fallbackToRetail && (
            <>
              <Text style={styles.commissionText}>
                Agent Rate: ₹{(Number(item.Commission) || 0).toFixed(2)}
              </Text>

              <Text style={styles.agentRateText}>
                {' | '}Gst Rate: ₹{(Number(item.AgentRate1) || 0).toFixed(2)}
              </Text>
            </>
          )}
        </View>

        <View style={styles.qtyPriceRow}>
          <TextInput
            value={item.Qty === '0' ? '' : item.Qty}
            placeholder="0"
            keyboardType="numeric"
            onChangeText={val => updateQty(item.ItemCode, val)}
            style={[styles.qtyInput, isSelected && styles.selectedQtyInput]}
          />

          <Text style={styles.price}>₹{total.toFixed(2)}</Text>
        </View>
      </View>
    );
  };
  const selectedCount = items.filter(it => Number(it.Qty) > 0).length;

  return (
    <>
      <SafeAreaView style={styles.safeHeader}>
        <StatusBar backgroundColor={HEADER_COLOR} barStyle="light-content" />
        <View style={styles.header}>
          <Ionicons
            name="arrow-back"
            size={22}
            color="#fff"
            marginTop={30}
            onPress={() => navigation.goBack()}
          />
          <Text style={styles.headerTitle}>Item Search</Text>

          <TouchableOpacity
            onPress={() => navigation.navigate('ArchiveScreen')}
          ></TouchableOpacity>
        </View>
      </SafeAreaView>

      <SafeAreaView style={styles.container}>
        <View style={styles.searchRow}>
          <TextInput
            placeholder="Search item"
            value={searchText}
            onChangeText={setSearchText}
            style={styles.searchInput}
            onSubmitEditing={onSearchPress}
          />
          <TouchableOpacity style={styles.searchBtn} onPress={onSearchPress}>
            <Ionicons name="arrow-forward" size={18} color="#fff" />
          </TouchableOpacity>
        </View>
        {loading && <ActivityIndicator size="large" color={HEADER_COLOR} />}
        <FlatList
          data={items}
          keyExtractor={it => it.ItemCode.toString()}
          renderItem={renderItem}
          contentContainerStyle={{ paddingBottom: 140 }}
        />
        <Modal visible={previewVisible} animationType="slide" transparent>
          <View
            style={{
              flex: 1,
              backgroundColor: 'rgba(0,0,0,0.4)',
              justifyContent: 'center',
            }}
          >
            <View
              style={{
                backgroundColor: '#fff',
                margin: 20,
                borderRadius: 16,
                padding: 20,
                maxHeight: '70%',
                elevation: 5,
              }}
            >
              <Text
                style={{
                  fontSize: 20,
                  fontWeight: '700',
                  marginBottom: 16,
                  textAlign: 'center',
                }}
              >
                Preview Items
              </Text>
              {/* Table Header */}
              <View
                style={{
                  flexDirection: 'row',
                  borderBottomWidth: 1,
                  borderColor: '#ddd',
                  paddingBottom: 8,
                  marginBottom: 8,
                }}
              >
                <Text style={{ flex: 2, fontWeight: '700', color: '#333' }}>
                  Item Name
                </Text>
                <Text
                  style={{
                    flex: 1,
                    fontWeight: '700',
                    color: '#333',
                    textAlign: 'center',
                  }}
                >
                  Qty
                </Text>
                <Text
                  style={{
                    flex: 1,
                    fontWeight: '700',
                    color: '#333',
                    textAlign: 'center',
                  }}
                >
                  Rate
                </Text>
                <Text
                  style={{
                    flex: 1,
                    fontWeight: '700',
                    color: '#333',
                    textAlign: 'center',
                  }}
                >
                  Total
                </Text>
              </View>
              {/* Table Rows */}
              <FlatList
                data={archiveItems}
                keyExtractor={item => item.ItemCode.toString()}
                renderItem={({ item, index }) => (
                  <View
                    style={{
                      flexDirection: 'row',
                      paddingVertical: 8,
                      backgroundColor: index % 2 === 0 ? '#F7FAFF' : '#FFF',
                      borderRadius: 6,
                    }}
                  >
                    <Text style={{ flex: 2, fontWeight: '600', color: '#222' }}>
                      {item.ItemNameEnglish}
                    </Text>
                    <Text
                      style={{
                        flex: 1,
                        textAlign: 'center',
                        color: '#007AFF',
                        fontWeight: '700',
                      }}
                    >
                      {item.Qty}
                    </Text>
                    <Text
                      style={{ flex: 1, textAlign: 'center', color: '#007AFF' }}
                    >
                      ₹{Number(item.Rate).toFixed(2)}
                    </Text>
                    <Text
                      style={{
                        flex: 1,
                        textAlign: 'center',
                        color: '#007AFF',
                        fontWeight: '700',
                      }}
                    >
                      ₹{(Number(item.Qty) * Number(item.Rate)).toFixed(2)}
                    </Text>
                  </View>
                )}
                ListEmptyComponent={
                  <Text
                    style={{
                      textAlign: 'center',
                      color: '#888',
                      marginVertical: 16,
                    }}
                  >
                    No items selected.
                  </Text>
                }
              />
              {/* Grand Total */}
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'flex-end',
                  marginTop: 16,
                }}
              >
                <Text
                  style={{ fontWeight: '800', fontSize: 19, color: '#333' }}
                >
                  Grand Total: ₹
                  {archiveItems
                    .reduce((sum, i) => sum + Number(i.Qty) * Number(i.Rate), 0)
                    .toFixed(2)}
                </Text>
              </View>
              {/* Close Button */}
              <TouchableOpacity
                onPress={() => setPreviewVisible(false)}
                style={{
                  marginTop: 18,
                  alignItems: 'center',
                  backgroundColor: '#007AFF',
                  borderRadius: 8,
                  paddingVertical: 10,
                  paddingHorizontal: 32,
                }}
              >
                <Text
                  style={{ color: '#fff', fontWeight: '700', fontSize: 16 }}
                >
                  Close
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
        <View
          style={[
            styles.previewBar,
            {
              paddingBottom: Math.max(insets.bottom, 10),
            },
          ]}
        >
          <View style={styles.bottomContainer}>
            {/* 👁 PREVIEW */}
            <TouchableOpacity
              style={[
                styles.eyeButton,
                archiveItems.length > 0 && styles.eyeActive,
              ]}
              onPress={() => setPreviewVisible(true)}
              disabled={archiveItems.length === 0}
            >
              <Ionicons
                name="eye"
                size={18}
                color={archiveItems.length > 0 ? '#fff' : '#888'}
              />
              <Text style={styles.eyeText}>
                Preview ({archiveItems.length})
              </Text>
            </TouchableOpacity>

            {/* 💰 GRAND TOTAL */}
            <View style={styles.totalContainer}>
              <Text style={styles.totalLabel}>Grand Total</Text>
              <Text style={styles.totalAmount}>
                ₹
                {archiveItems
                  .reduce((sum, i) => sum + Number(i.Qty) * Number(i.Rate), 0)
                  .toFixed(2)}
              </Text>
            </View>

            {/* 🛒 ADD TO CART */}
            <TouchableOpacity
              style={[
                styles.cartButton,
                archiveItems.length === 0 && styles.cartDisabled,
              ]}
              disabled={archiveItems.length === 0}
              onPress={onAddToCartPress}
            >
              <Text style={styles.cartText}>Add To Cart</Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    </>
  );
}

/* ================= STYLES ================= */

const styles = StyleSheet.create({
  safeHeader: { backgroundColor: HEADER_COLOR },
  container: {
    flex: 1,
    backgroundColor: '#EAF2FB',
  },

  header: {
    height: 96,
    backgroundColor: HEADER_COLOR,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },

  headerTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
    marginTop: 32,
  },

  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    margin: 16,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 50,
  },

  searchInput: { flex: 1, fontSize: 16 },

  searchBtn: {
    backgroundColor: HEADER_COLOR,
    width: 38,
    height: 38,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },

  card: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 14,
    borderRadius: 14,
  },

  row: { flexDirection: 'row' },
  content: { flex: 1, marginLeft: 10 },

  name: { fontSize: 15, fontWeight: '700', color: '#333' },
  marathiName: { fontSize: 14, color: '#666', marginTop: 2 },

  rateRow: {
    flexDirection: 'row',
    marginTop: 4,
  },

  agentRateText: {
    color: '#007AFF',
    fontWeight: '600',
    fontSize: 13,
  },

  salesRateText: {
    color: '#0A84FF',
    fontWeight: '600',
    fontSize: 13,
  },

  qtyPriceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },

  qtyInput: {
    width: 80,
    height: 46,
    borderWidth: 2,
    borderColor: '#007AFF',
    borderRadius: 8,
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '700',
  },

  price: { fontWeight: '800', color: '#007AFF' },

  cartBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 70,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderColor: '#ddd',
    paddingHorizontal: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  cartText: { fontSize: 14, fontWeight: '700' },

  cartBtn: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 10,
  },

  cartBtnText: { color: '#fff', fontWeight: '700' },
  previewBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    paddingTop: 10,
    paddingHorizontal: 12,
    borderTopWidth: 1,
    borderColor: '#ddd',
    elevation: 10,
  },
  previewBtnFull: {
    backgroundColor: '#007AFF',
    paddingVertical: 14,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },

  previewText: {
    color: '#fff',
    fontWeight: '700',
    marginLeft: 8,
    fontSize: 16,
  },
  selectedCard: {
    backgroundColor: '#E6F2FF',
    borderWidth: 2,
    borderColor: '#007AFF',
  },

  selectedQtyInput: {
    backgroundColor: '#D9EBFF',
  },
  bottomContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  eyeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: '#E0E0E0',
  },

  eyeActive: {
    backgroundColor: '#007AFF',
  },

  eyeText: {
    marginLeft: 5,
    fontWeight: '700',
    color: '#fff',
    fontSize: 13,
  },

  totalContainer: {
    alignItems: 'center',
  },

  totalLabel: {
    fontSize: 12,
    color: '#666',
  },

  totalAmount: {
    fontSize: 16,
    fontWeight: '800',
    color: '#007AFF',
  },

  cartButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 10,
  },

  cartDisabled: {
    backgroundColor: '#A0A0A0',
  },

  cartText: {
    color: '#fff',
    fontWeight: '700',
  },
});
