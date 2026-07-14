import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  ActivityIndicator,
  ScrollView,
  Alert,
  Dimensions,
  Image,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import axios from 'axios';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useSelector } from 'react-redux';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BASE_URL } from '@env';

const { width } = Dimensions.get('window');

const wp = p => (width * p) / 100;
const scaleFont = size => (width / 375) * size;
const scale = size => (width / 375) * size;

const TEMPLATE_API_URL = `${BASE_URL}/api/templates`;
const headerBackgroundColor = '#4A90E2';

const TemplateScreen = () => {
  const navigation = useNavigation();
  const isFocused = useIsFocused();

  const [agentCode, setAgentCode] = useState(null);
  const [jwtToken, setJwtToken] = useState(null);

  const [loading, setLoading] = useState(false);
  const [popular, setPopular] = useState([]);
  const [addOns, setAddOns] = useState([]);
  const insets = useSafeAreaInsets();
  const [deptCode, setDeptCode] = useState(null);

  const [selectedTemplates, setSelectedTemplates] = useState([]);
     
  const cartItems = useSelector(state => state.cart?.items || []);
  const cartCount = cartItems.length;

  useEffect(() => {
    const loadData = async () => {
      const savedCode = await AsyncStorage.getItem('saved_agent_code');
      const token = await AsyncStorage.getItem('jwt_token');
      const storedDept = await AsyncStorage.getItem('deptCode');

      if (savedCode) setAgentCode(Number(savedCode));
      if (token) setJwtToken(token);
      if (storedDept) setDeptCode(Number(storedDept));
    };

    loadData();
  }, []);

  /* =========================
     FETCH TEMPLATES
  ========================== */
  useEffect(() => {
    if (agentCode && jwtToken && isFocused) {
      fetchTemplates();
    }
  }, [agentCode, jwtToken, isFocused]);

  const fetchTemplates = async () => {
    try {
      setLoading(true);

      const res = await axios.get(
        `${TEMPLATE_API_URL}?agentCode=${agentCode}`,
        {
          headers: {
            Authorization: `Bearer ${jwtToken}`,
            'Content-Type': 'application/json',
          },
        },
      );
      console.log('Templates API Response:', res.data);

      const data = res.data || {};

      let allTemplates = [];

      if (Array.isArray(data.templates)) {
        allTemplates = data.templates;
      } else {
        if (Array.isArray(data.Popular))
          allTemplates.push(
            ...data.Popular.map(t => ({ ...t, templateType: 'Popular' })),
          );

        if (Array.isArray(data.AddOn))
          allTemplates.push(
            ...data.AddOn.map(t => ({ ...t, templateType: 'AddOn' })),
          );
      }

      setPopular(allTemplates.filter(t => t.templateType === 'Popular'));
      setAddOns(allTemplates.filter(t => t.templateType === 'AddOn'));
    } catch (e) {
      Alert.alert('Error', 'Failed to fetch templates.');
    } finally {
      setLoading(false);
    }
  };

  /* =========================
     DELETE TEMPLATE
  ========================== */
  const deleteTemplate = templateId => {
    Alert.alert('Delete Template', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await axios.delete(`${TEMPLATE_API_URL}/${templateId}`, {
              headers: {
                Authorization: `Bearer ${jwtToken}`,
                'Content-Type': 'application/json',
              },
            });

            fetchTemplates();
          } catch {
            Alert.alert('Error', 'Failed to delete template.');
          }
        },
      },
    ]);
  };

  const toggleSelect = template => {
    setSelectedTemplates(prev =>
      prev.some(t => t._id === template._id)
        ? prev.filter(t => t._id !== template._id)
        : [...prev, template],
    );
  };

  const onPressTemplate = template => {
    navigation.navigate('CategoryTemplatesScreen', {
      templates: [template],
      templateName: template.templateName,
      templateType: template.templateType,
    });
  };

  const renderTemplateCard = (item, style) => {
    const isSelected = selectedTemplates.some(t => t._id === item._id);

    return (
      <View
        key={item._id}
        style={[
          style,
          isSelected && {
            borderWidth: 2,
            borderColor: '#4A90E2',
          },
        ]}
      >
        <TouchableOpacity
          onPress={() => deleteTemplate(item._id)}
          style={styles.deleteButton}
        >
          <Ionicons name="trash" size={20} color="#000" />
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.9}
          onPress={() => onPressTemplate(item)}
          onLongPress={() => toggleSelect(item)}
        >
          <Text style={[styles.categoryText, { fontSize: scaleFont(18) }]}>
            {item.templateName}
          </Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar
        backgroundColor={headerBackgroundColor}
        barStyle="light-content"
      />

      {/* HEADER */}
      <View style={styles.headerContainer}>
        <View style={styles.headerRow}>
          <Image
            source={require('../Images/logoto.png')}
            style={{ width: wp(10), height: wp(10), resizeMode: 'contain' }}
          />

          <View style={styles.storeInfoContainer}>
            <Text style={[styles.storeName, { fontSize: scaleFont(20) }]}>
              Yalgud
            </Text>
          </View>

          <TouchableOpacity
            onPress={() =>
              navigation.navigate('AddToCartScreen', {
                agentCode,
                deptCode,
              })
            }
          >
            <Ionicons name="cart" size={scaleFont(24)} color="#fff" />
            {cartCount > 0 && (
              <View style={styles.cartBadge}>
                <Text style={styles.cartBadgeText}>
                  {cartCount > 99 ? '99+' : cartCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: scale(200) }}>
        {loading ? (
          <ActivityIndicator
            size="large"
            color={headerBackgroundColor}
            style={{ marginTop: scale(60) }}
          />
        ) : (
          <>
            {/* POPULAR */}
            <Text style={styles.sectionTitle}>Best Sellers</Text>
            {popular.length === 0 ? (
              <Text style={styles.emptyText}>No popular templates.</Text>
            ) : (
              popular.map(t => renderTemplateCard(t, styles.categoryCard))
            )}

            {/* ADD ONS */}
            <Text style={styles.sectionTitle}>Add-Ons & Extras</Text>
            {addOns.length === 0 ? (
              <Text style={styles.emptyText}>No add-ons saved.</Text>
            ) : (
              addOns.map(t => renderTemplateCard(t, styles.addOnCard))
            )}
          </>
        )}
      </ScrollView>

      {selectedTemplates.length > 0 && (
        <TouchableOpacity
          style={styles.proceedButton}
          onPress={() =>
            navigation.navigate('CategoryTemplatesScreen', {
              templates: selectedTemplates,
              templateName: 'Combined Templates',
              templateType: 'multiple',
              deptCode: deptCode,
            })
          }
        >
          <Text style={styles.proceedText}>
            Proceed ({selectedTemplates.length})
          </Text>
        </TouchableOpacity>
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

          {
            label: 'Template',
            icon: 'albums',
            screen: 'TemplateScreen',
            active: true,
          },
          { label: 'Profile', icon: 'person', screen: 'ProfileScreen' },
        ].map(({ label, icon, screen, active }) => (
          <TouchableOpacity
            key={label}
            style={styles.navButton}
            onPress={() =>
              !active && navigation.navigate(screen, { agentCode })
            }
          >
            <Ionicons name={icon} size={20} color={active ? '#000' : '#fff'} />
            <Text style={[styles.navText, active && { color: '#000' }]}>
              {label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </SafeAreaView>
  );
};

export default TemplateScreen;

/* =========================
   STYLES
========================== */
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#EAF4FF' },

  headerContainer: {
    backgroundColor: headerBackgroundColor,
    paddingVertical: scale(15),
    paddingHorizontal: scale(20),
    paddingTop: scale(45),
    elevation: 6,
  },

  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  storeInfoContainer: { flex: 1, alignItems: 'center' },
  storeName: { color: '#fff', fontWeight: '800' },

  cartBadge: {
    position: 'absolute',
    right: -4,
    top: -6,
    backgroundColor: '#E53935',
    borderRadius: 12,
    minWidth: scale(18),
    alignItems: 'center',
  },

  cartBadgeText: { color: '#fff', fontWeight: 'bold' },

  sectionTitle: {
    marginHorizontal: scale(20),
    marginTop: scale(18),
    fontSize: scaleFont(20),
    fontWeight: '700',
  },

  emptyText: { marginLeft: 20, marginTop: 20, color: '#666' },

  categoryCard: {
    backgroundColor: '#fff',
    borderRadius: scale(12),
    width: width - scale(30),
    alignSelf: 'center',
    padding: scale(20),
    borderLeftWidth: scale(6),
    borderLeftColor: '#4A90E2',
    elevation: 5,
    marginTop: scale(18),
  },

  addOnCard: {
    backgroundColor: '#fff',
    borderRadius: scale(12),
    width: width - scale(30),
    alignSelf: 'center',
    padding: scale(16),
    borderLeftWidth: scale(4),
    borderLeftColor: '#4A90E2',
    elevation: 3,
    marginTop: scale(12),
  },

  categoryText: { fontWeight: '700', color: '#1C1C1C' },

  deleteButton: {
    position: 'absolute',
    top: scale(12),
    right: scale(12),
    zIndex: 10,
  },

  footer: {
    width: '100%',
    backgroundColor: '#2380FB',
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderTopWidth: 0.5,
    borderTopColor: '#ccc',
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
  proceedButton: {
    position: 'absolute',
    bottom: scale(75),
    left: scale(20),
    right: scale(20),
    backgroundColor: '#4A90E2',
    paddingVertical: scale(14),
    borderRadius: scale(12),
    alignItems: 'center',
  },

  proceedText: { color: '#fff', fontSize: scaleFont(18), fontWeight: '700' },
});
