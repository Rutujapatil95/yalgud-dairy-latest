import React, { useState } from 'react';

import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import api from '../services/api';
import { API_CONFIG } from '../config/apiConfig';

import Toast from 'react-native-toast-message';

import { useNavigation, useRoute } from '@react-navigation/native';

const WhatsAppPhoneSelection = () => {
  const navigation = useNavigation();

  const route = useRoute();

  const { agentCode, agentData, jwtToken } = route.params;

  const [selectedPhone, setSelectedPhone] = useState('');

  const [loading, setLoading] = useState(false);

  const phoneNumbers = [];

  if (agentData?.Phone && agentData.Phone !== '0') {
    phoneNumbers.push({
      type: 'फोन नंबर',
      icon: '☎️',
      number: agentData.Phone,
    });
  }

  const mobileNumber =
    agentData?.MobileNo || agentData?.mobileNo || agentData?.Mobile || null;

  if (mobileNumber && mobileNumber !== '0') {
    phoneNumbers.push({
      type: 'मोबाईल नंबर (Primary)',
      icon: '📱',
      number: mobileNumber,
    });
  }

  // Log available numbers for debugging
  React.useEffect(() => {
    console.log('📞 Available Phone Numbers:');
    phoneNumbers.forEach((phone, index) => {
      console.log(`  ${index + 1}. ${phone.type}: ${phone.number}`);
    });
  }, [phoneNumbers.length]);

  const sendOtp = async () => {
    if (!selectedPhone) {
      Toast.show({
        type: 'error',
        text1: 'कृपया नंबर निवडा',
      });

      return;
    }

    setLoading(true);

    try {
      console.log('🚀 Sending OTP Request:');
      console.log(`   Agent Code: ${agentCode}`);
      console.log(`   Selected Phone: ${selectedPhone}`);
      console.log(
        `   Backend URL: ${API_CONFIG.BACKEND_URL}${API_CONFIG.SEND_OTP}`,
      );

      const response = await api.post(
        `${API_CONFIG.BACKEND_URL}${API_CONFIG.SEND_OTP}`,
        {
          agentCode,
          selectedPhone,
        },
      );

      console.log('✅ OTP Response:', response.data);

      if (response.data.success) {
        console.log('✅ OTP Sent Successfully');

        Toast.show({
          type: 'success',
          text1: 'OTP WhatsApp वर पाठवला',
        });

        // ✅ IMPORTANT FIX
        navigation.replace('WhatsAppOtpVerification', {
          agentCode,
          agentData,
          selectedPhone,
          jwtToken,
        });
      }
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: error?.response?.data?.message || 'OTP पाठवण्यात अडचण',
      });
    } finally {
      setLoading(false);
    }
  };

  const reportIssue = async () => {
    try {
      await api.post(`${API_CONFIG.BACKEND_URL}${API_CONFIG.REPORT_ISSUE}`, {
        agentCode,
        phone: agentData?.Phone,
        mobile: agentData?.MobileNo || agentData?.mobileNo || agentData?.Mobile,
        reason: 'No WhatsApp Number',
      });

      Toast.show({
        type: 'success',
        text1: 'यलगुड रेकॉर्ड टीमला माहिती पाठवली',
      });
    } catch (error) {}
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.topHeader}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() =>
              navigation.reset({
                index: 0,
                routes: [{ name: 'LoginScreen' }],
              })
            }
          >
            <Text style={styles.backArrow}>←</Text>
          </TouchableOpacity>

          <Text style={styles.backText}>Back to Login</Text>
        </View>
        <Text style={styles.title}>WhatsApp Verification</Text>

        <Text style={styles.subtitle}>OTP पाठवण्यासाठी नंबर निवडा</Text>

        {phoneNumbers.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>
              आपल्या खात्यात मोबाईल नंबर उपलब्ध नाही.
            </Text>

            <Text style={styles.emptyText}>
              कृपया यलगुड रेकॉर्ड रूमशी संपर्क साधा.
            </Text>

            <TouchableOpacity style={styles.reportBtn} onPress={reportIssue}>
              <Text style={styles.reportText}>रेकॉर्ड रूम ला कळवा</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {phoneNumbers.map((item, index) => (
              <TouchableOpacity
                key={index}
                style={[
                  styles.card,

                  selectedPhone === item.number && styles.selectedCard,
                ]}
                onPress={() => setSelectedPhone(item.number)}
              >
                <Text style={styles.cardType}>
                  {item.icon} {item.type}
                </Text>

                <Text style={styles.cardNumber}>{item.number}</Text>

                <Text style={styles.cardSub}>
                  WhatsApp OTP will be sent here
                </Text>

                {selectedPhone === item.number && (
                  <Text style={styles.selectedIndicator}>✅ Selected</Text>
                )}
              </TouchableOpacity>
            ))}

            <TouchableOpacity style={styles.button} onPress={sendOtp}>
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.buttonText}>WhatsApp OTP पाठवा</Text>
              )}
            </TouchableOpacity>
          </>
        )}

        <View style={styles.noteBox}>
          <Text style={styles.noteTitle}>महत्वाची सूचना</Text>

          <Text style={styles.noteText}>
            OTP प्राप्त झाला नाही तर कृपया यलगुड रेकॉर्ड टीमशी संपर्क साधा.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default WhatsAppPhoneSelection;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F9FF',
  },

  scroll: {
    padding: 20,
  },

  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#056BF1',
    marginTop: 30,
  },

  subtitle: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
    marginBottom: 30,
  },

  card: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 18,
    marginBottom: 15,
    borderWidth: 2,
    borderColor: '#ddd',
  },

  selectedCard: {
    borderColor: '#056BF1',
    backgroundColor: '#EEF5FF',
  },

  cardType: {
    color: '#666',
    fontSize: 15,
  },

  cardNumber: {
    fontSize: 24,
    fontWeight: '700',
    marginTop: 5,
    color: '#111',
  },

  button: {
    backgroundColor: '#056BF1',
    padding: 18,
    borderRadius: 18,
    alignItems: 'center',
    marginTop: 20,
  },

  buttonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 18,
  },

  emptyBox: {
    backgroundColor: '#FFF2F2',
    padding: 20,
    borderRadius: 20,
  },

  emptyText: {
    fontSize: 16,
    color: '#D00000',
    lineHeight: 25,
  },

  reportBtn: {
    backgroundColor: '#FF3B30',
    padding: 16,
    borderRadius: 15,
    marginTop: 20,
    alignItems: 'center',
  },

  reportText: {
    color: '#fff',
    fontWeight: '700',
  },

  noteBox: {
    backgroundColor: '#FFF8E8',
    padding: 20,
    borderRadius: 20,
    marginTop: 40,
  },

  noteTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#D97706',
    marginBottom: 10,
  },

  noteText: {
    fontSize: 15,
    lineHeight: 25,
    color: '#7C5C00',
  },
  cardSub: {
    marginTop: 8,
    fontSize: 13,
    color: '#777',
    textAlign: 'center',
  },
  selectedIndicator: {
    marginTop: 10,
    fontSize: 14,
    color: '#056BF1',
    fontWeight: '700',
    textAlign: 'center',
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 20,
  },

  backButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#056BF1',
    justifyContent: 'center',
    alignItems: 'center',
  },

  backArrow: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '700',
  },

  backText: {
    marginLeft: 12,
    fontSize: 16,
    fontWeight: '700',
    color: '#056BF1',
  },
});
