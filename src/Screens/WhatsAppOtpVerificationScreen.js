import React, { useState, useEffect } from 'react';

import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ActivityIndicator,
  Dimensions,
  ScrollView,
  ImageBackground,
} from 'react-native';

import Ionicons from 'react-native-vector-icons/Ionicons';
import Toast from 'react-native-toast-message';
import AsyncStorage from '@react-native-async-storage/async-storage';

import api from '../services/api';
import { API_CONFIG } from '../config/apiConfig';

const { width } = Dimensions.get('window');
const scale = size => (width / 375) * size;

const WhatsAppOtpVerification = ({ navigation, route }) => {
  const { agentCode, agentData, selectedPhone, jwtToken } = route.params || {};

  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!agentCode || !selectedPhone) {
      Toast.show({
        type: 'error',
        text1: 'Required data missing',
      });

      navigation.goBack();
    }
  }, []);

  // VERIFY OTP
  const verifyOtp = async () => {
    if (!otp || otp.length !== 6) {
      Toast.show({
        type: 'error',
        text1: 'कृपया 6 अंकी OTP टाका',
      });

      return;
    }

    setLoading(true);

    try {
      console.log('🔐 Verifying OTP');

      const response = await api.post(
        `${API_CONFIG.BACKEND_URL}${API_CONFIG.VERIFY_OTP}`,
        {
          agentCode,
          selectedPhone,
          otp,
        },
      );

      console.log('✅ VERIFY RESPONSE:', response.data);

      if (response.data.success) {
        console.log('JWT FROM PARAMS =', jwtToken);
        if (jwtToken) {
          await AsyncStorage.setItem('jwt_token', String(jwtToken));
        }

        await AsyncStorage.setItem('otp_verified', 'true');

        Toast.show({
          type: 'success',
          text1: 'OTP Verification Successful',
        });

        // ✅ GO TO CREATE PIN SCREEN
        navigation.reset({
          index: 0,
          routes: [
            {
              name: 'CreatePinScreen',
              params: {
                agentCode,
                agentData,
                selectedPhone,
                jwtToken,
              },
            },
          ],
        });
      } else {
        Toast.show({
          type: 'error',
          text1: response.data.message || 'OTP चुकीचा आहे',
        });
      }
    } catch (error) {
      console.log('❌ VERIFY ERROR:', error);

      Toast.show({
        type: 'error',
        text1: error?.response?.data?.message || 'OTP Verification Failed',
      });
    } finally {
      setLoading(false);
    }
  };

  // RESEND OTP
  const resendOtp = async () => {
    try {
      setLoading(true);

      const response = await api.post(
        `${API_CONFIG.BACKEND_URL}${API_CONFIG.RESEND_OTP}`,
        {
          agentCode,
          selectedPhone,
        },
      );

      if (response.data.success) {
        Toast.show({
          type: 'success',
          text1: 'OTP पुन्हा पाठवला',
        });
      } else {
        Toast.show({
          type: 'error',
          text1: response.data.message,
        });
      }
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'OTP पुन्हा पाठवण्यात अडचण',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <ImageBackground
      source={require('../Images/bgimage.jpg')}
      style={styles.backgroundImage}
    >
      <SafeAreaView style={styles.container}>
        <ScrollView showsVerticalScrollIndicator={false}>
          {/* HEADER */}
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
              <Ionicons name="arrow-back" size={22} color="#fff" />
            </TouchableOpacity>

            <Text style={styles.backText}>Back to Login</Text>
          </View>

          {/* CARD */}
          <View style={styles.card}>
            <View style={styles.header}>
              <Ionicons name="logo-whatsapp" size={50} color="#25D366" />

              <Text style={styles.title}>OTP Verification</Text>

              <Text style={styles.subtitle}>WhatsApp वर आलेला OTP टाका</Text>
            </View>

            {/* SELECTED NUMBER */}
            <View style={styles.phoneDisplayBox}>
              <Ionicons name="call" size={22} color="#25D366" />

              <Text style={styles.selectedPhone}>{selectedPhone}</Text>
            </View>

            {/* OTP INPUT */}
            <Text style={styles.otpLabel}>6-अंकी OTP टाका</Text>

            <TextInput
              placeholder="000000"
              value={otp}
              onChangeText={text => setOtp(text.replace(/[^0-9]/g, ''))}
              keyboardType="number-pad"
              maxLength={6}
              style={styles.otpInput}
              placeholderTextColor="#999"
            />

            {/* VERIFY BUTTON */}
            <TouchableOpacity
              style={[
                styles.verifyButton,
                (otp.length !== 6 || loading) && styles.verifyButtonDisabled,
              ]}
              onPress={verifyOtp}
              disabled={otp.length !== 6 || loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Ionicons name="checkmark-circle" size={20} color="#fff" />

                  <Text style={styles.verifyButtonText}>Verify OTP</Text>
                </>
              )}
            </TouchableOpacity>

            {/* RESEND */}
            <TouchableOpacity style={styles.resendButton} onPress={resendOtp}>
              <Text style={styles.resendText}>OTP पुन्हा पाठवा</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    </ImageBackground>
  );
};

export default WhatsAppOtpVerification;

const styles = StyleSheet.create({
  backgroundImage: {
    flex: 1,
    resizeMode: 'cover',
  },

  container: {
    flex: 1,
    backgroundColor: 'rgba(245,249,255,0.96)',
    paddingHorizontal: scale(16),
  },

  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: scale(15),
    marginBottom: scale(15),
  },

  backButton: {
    width: scale(42),
    height: scale(42),
    borderRadius: scale(21),
    backgroundColor: '#056BF1',
    justifyContent: 'center',
    alignItems: 'center',
  },

  backText: {
    marginLeft: scale(12),
    fontSize: scale(16),
    fontWeight: '700',
    color: '#056BF1',
  },

  card: {
    backgroundColor: '#fff',
    borderRadius: scale(24),
    padding: scale(24),
    marginTop: scale(20),
    elevation: 6,
    marginBottom: scale(30),
  },

  header: {
    alignItems: 'center',
    marginBottom: scale(25),
  },

  title: {
    fontSize: scale(30),
    fontWeight: '700',
    color: '#056BF1',
    marginTop: scale(12),
  },

  subtitle: {
    marginTop: scale(10),
    color: '#666',
    fontSize: scale(15),
    textAlign: 'center',
  },

  phoneDisplayBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8F5E9',
    borderLeftWidth: 4,
    borderLeftColor: '#25D366',
    padding: scale(16),
    borderRadius: scale(14),
    marginBottom: scale(22),
  },

  selectedPhone: {
    marginLeft: scale(10),
    fontSize: scale(18),
    fontWeight: '700',
    color: '#1B5E20',
  },

  otpLabel: {
    fontSize: scale(15),
    fontWeight: '700',
    color: '#333',
    marginBottom: scale(12),
  },

  otpInput: {
    borderWidth: 2,
    borderColor: '#056BF1',
    borderRadius: scale(18),
    height: scale(65),
    textAlign: 'center',
    fontSize: scale(28),
    letterSpacing: scale(10),
    color: '#056BF1',
    fontWeight: '700',
    marginBottom: scale(25),
  },

  verifyButton: {
    backgroundColor: '#056BF1',
    height: scale(58),
    borderRadius: scale(18),
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    gap: scale(8),
  },

  verifyButtonDisabled: {
    backgroundColor: '#BDBDBD',
  },

  verifyButtonText: {
    color: '#fff',
    fontSize: scale(17),
    fontWeight: '700',
  },

  resendButton: {
    marginTop: scale(22),
    alignItems: 'center',
  },

  resendText: {
    color: '#056BF1',
    fontSize: scale(15),
    fontWeight: '700',
  },
});
