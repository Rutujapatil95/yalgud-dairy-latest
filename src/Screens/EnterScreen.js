// import React, { useState, useRef, useEffect } from 'react';
// import {
//   View,
//   Text,
//   TextInput,
//   TouchableOpacity,
//   StyleSheet,
//   SafeAreaView,
//   Alert,
//   Animated,
//   Dimensions,
//   ImageBackground,
// } from 'react-native';

// import AsyncStorage from '@react-native-async-storage/async-storage';
// import axios from 'axios';
// import { useNavigation } from '@react-navigation/native';
// import { BASE_URL } from '@env';

// const { width, height } = Dimensions.get('window');
// const rW = pct => (width * pct) / 100;
// const rH = pct => (height * pct) / 100;
// const rF = size => size * (width / 375);

// const EnterScreen = () => {
//   const navigation = useNavigation();

//   const [pin, setPin] = useState(['', '', '', '']);
//   const inputRefs = useRef([]);
//   const animatedScales = useRef(pin.map(() => new Animated.Value(0))).current;

//   const [agentCode, setAgentCode] = useState('');
//   const [deviceId, setDeviceId] = useState('');

//   useEffect(() => {
//     const loadValues = async () => {
//       const savedAgent = await AsyncStorage.getItem('saved_agent_code');
//       const savedDevice = await AsyncStorage.getItem('saved_device_id');
//       const token = await AsyncStorage.getItem('jwt_token');

//       console.log('🔐 JWT:', token);
//       console.log('📥 Loaded:', { savedAgent, savedDevice });

//       setAgentCode(savedAgent);
//       setDeviceId(savedDevice);
//     };

//     loadValues();
//   }, []);

//   const handleChange = (text, index) => {
//     if (text && !/^\d$/.test(text)) return;

//     const newPin = [...pin];
//     newPin[index] = text;
//     setPin(newPin);

//     Animated.timing(animatedScales[index], {
//       toValue: text ? 1 : 0,
//       duration: 200,
//       useNativeDriver: true,
//     }).start();

//     if (text && index < 3) {
//       inputRefs.current[index + 1]?.focus();
//     }
//   };

//   const handleKeyPress = ({ nativeEvent }, index) => {
//     if (nativeEvent.key === 'Backspace') {
//       const newPin = [...pin];
//       if (newPin[index]) {
//         newPin[index] = '';
//       } else if (index > 0) {
//         newPin[index - 1] = '';
//         inputRefs.current[index - 1]?.focus();
//       }
//       setPin(newPin);
//     }
//   };

//   const handlePinSubmit = async () => {
//     if (pin.includes('')) {
//       return Alert.alert('Error', 'Enter all 4 digits');
//     }

//     try {
//       const token = await AsyncStorage.getItem('jwt_token');
//       if (!token) {
//         return Alert.alert('Session Expired', 'Please login again');
//       }

//       const payload = {
//         pin: pin.join(''),
//         AgentCode: agentCode,
//         DeviceId: deviceId,
//       };

//       const res = await axios.post(`${BASE_URL}/api/user/verify-pin`, payload, {
//         headers: {
//           Authorization: `Bearer ${token}`,
//         },
//       });

//       Alert.alert('Success', res.data.message);

//       setPin(['', '', '', '']);
//       animatedScales.forEach(v => v.setValue(0));

//       navigation.replace('Offerscreen');
//     } catch (err) {
//       Alert.alert('Error', err?.response?.data?.message || 'Incorrect PIN');

//       setPin(['', '', '', '']);
//       animatedScales.forEach(v => v.setValue(0));
//       inputRefs.current[0]?.focus();
//     }
//   };

//   const handleForgotPin = async () => {
//     Alert.alert('Forgot PIN', 'Your existing PIN will be deleted. Continue?', [
//       { text: 'Cancel', style: 'cancel' },
//       {
//         text: 'Yes',
//         onPress: async () => {
//           try {
//             const token = await AsyncStorage.getItem('jwt_token');
//             if (!token) {
//               return Alert.alert('Session Expired', 'Please login again');
//             }

//             const payload = {
//               AgentCode: agentCode,
//               DeviceId: deviceId,
//             };

//             console.log('📤 Delete PIN:', payload);

//             const res = await axios.post(
//               `${BASE_URL}/api/user/delete-pin`,
//               payload,
//               {
//                 headers: {
//                   Authorization: `Bearer ${token}`,
//                 },
//               },
//             );

//             Alert.alert('Success', res.data.message);

//             setPin(['', '', '', '']);
//             animatedScales.forEach(v => v.setValue(0));

//             navigation.replace('CreatePinScreen');
//           } catch (err) {
//             Alert.alert(
//               'Error',
//               err?.response?.data?.message || 'Failed to reset PIN',
//             );
//           }
//         },
//       },
//     ]);
//   };

//   return (
//     <ImageBackground
//       source={require('../Images/bgimage.jpg')}
//       style={styles.bg}
//     >
//       <SafeAreaView style={styles.container}>
//         <Text style={styles.title}>Enter PIN</Text>

//         <View style={styles.pinRow}>
//           {pin.map((digit, index) => (
//             <View key={index} style={styles.inputWrapper}>
//               <Animated.View
//                 style={[
//                   styles.circleBackground,
//                   {
//                     transform: [{ scale: animatedScales[index] }],
//                     opacity: animatedScales[index],
//                   },
//                 ]}
//               />
//               <TextInput
//                 ref={ref => (inputRefs.current[index] = ref)}
//                 style={[styles.pinInput, { color: '#000' }]}
//                 keyboardType="number-pad"
//                 maxLength={1}
//                 value={digit}
//                 secureTextEntry
//                 selectionColor="#000"
//                 cursorColor="#000"
//                 onChangeText={t => handleChange(t, index)}
//                 onKeyPress={e => handleKeyPress(e, index)}
//                 autoFocus={index === 0}
//               />
//             </View>
//           ))}
//         </View>

//         <TouchableOpacity style={styles.loginButton} onPress={handlePinSubmit}>
//           <Text style={styles.loginText}>Continue</Text>
//         </TouchableOpacity>

//         {/* FORGOT PIN */}
//         <TouchableOpacity onPress={handleForgotPin}>
//           <Text style={styles.forgotText}>Forgot PIN?</Text>
//         </TouchableOpacity>
//       </SafeAreaView>
//     </ImageBackground>
//   );
// };

// const BOX = rW(16);

// const styles = StyleSheet.create({
//   bg: { flex: 1, width, height },
//   container: {
//     flex: 1,
//     justifyContent: 'center',
//     alignItems: 'center',
//     paddingHorizontal: rW(5),
//   },
//   title: {
//     fontSize: rF(28),
//     fontWeight: 'bold',
//     marginBottom: rH(5),
//     color: '#000',
//   },
//   pinRow: {
//     flexDirection: 'row',
//     width: rW(70),
//     justifyContent: 'space-between',
//     marginBottom: rH(4),
//   },
//   inputWrapper: {
//     width: BOX,
//     height: BOX,
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
//   circleBackground: {
//     position: 'absolute',
//     width: BOX,
//     height: BOX,
//     backgroundColor: '#fff',
//     borderRadius: 20,
//     opacity: 0.3,
//   },
//   pinInput: {
//     width: BOX * 0.9,
//     height: BOX * 0.9,
//     backgroundColor: 'rgba(0,0,0,0.05)',
//     borderWidth: 2,
//     borderColor: '#000',
//     fontSize: rF(30),
//     textAlign: 'center',
//   },
//   loginButton: {
//     backgroundColor: '#007bff',
//     paddingVertical: rH(1.5),
//     paddingHorizontal: rW(20),
//     borderRadius: 10,
//     marginTop: rH(2),
//   },
//   loginText: {
//     color: '#fff',
//     fontSize: rF(17),
//     fontWeight: 'bold',
//   },
//   forgotText: {
//     marginTop: rH(2),
//     color: '#007bff',
//     fontSize: rF(15),
//     fontWeight: '600',
//   },
// });

// export default EnterScreen;








import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Alert,
  Animated,
  Dimensions,
  ImageBackground,
} from 'react-native';

import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { useNavigation } from '@react-navigation/native';
import { BASE_URL } from '@env';
const { width, height } = Dimensions.get('window');
const rW = pct => (width * pct) / 100;
const rH = pct => (height * pct) / 100;
const rF = size => size * (width / 375);

const EnterScreen = () => {
  const navigation = useNavigation();

  const [pin, setPin] = useState(['', '', '', '']);
  const inputRefs = useRef([]);
  const animatedScales = useRef(pin.map(() => new Animated.Value(0))).current;

  const [agentCode, setAgentCode] = useState('');
  const [deviceId, setDeviceId] = useState('');
  const refreshAgentData = async () => {
  try {
    const agentCode = await AsyncStorage.getItem('saved_agent_code');
    const token = await AsyncStorage.getItem('jwt_token');

    const response = await axios.get(
      `${BASE_URL}/api/agent/${agentCode}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );

    const agent = response.data.data;

    await AsyncStorage.setItem(
      'SalesRouteCode',
      String(agent.SalesRouteCode),
    );

    await AsyncStorage.setItem(
      'deptCode',
      String(agent.DeptCode),
    );

    console.log('✅ Route Updated:', agent.SalesRouteCode);
  } catch (error) {
    console.log('Refresh Error:', error);
  }
};
  
  /* ================= SESSION EXPIRED ================= */
  const handleSessionExpired = async () => {
    await AsyncStorage.multiRemove([
      'jwt_token',
      'saved_agent_code',
      'saved_device_id',
    ]);

    Alert.alert('Session Expired', 'Please login again');

    navigation.reset({
      index: 0,
      routes: [{ name: 'LoginScreen' }],
    });
  };

  useEffect(() => {
    const loadValues = async () => {
      const savedAgent = await AsyncStorage.getItem('saved_agent_code');
      const savedDevice = await AsyncStorage.getItem('saved_device_id');
      const token = await AsyncStorage.getItem('jwt_token');

      if (!token) {
        handleSessionExpired();
        return;
      }

      setAgentCode(savedAgent);
      setDeviceId(savedDevice);

       await refreshAgentData();
    };

    loadValues();
  }, []);

  const handleChange = (text, index) => {
    if (text && !/^\d$/.test(text)) return;

    const newPin = [...pin];
    newPin[index] = text;
    setPin(newPin);

    Animated.timing(animatedScales[index], {
      toValue: text ? 1 : 0,
      duration: 200,
      useNativeDriver: true,
    }).start();

    if (text && index < 3) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = ({ nativeEvent }, index) => {
    if (nativeEvent.key === 'Backspace') {
      const newPin = [...pin];

      if (newPin[index]) {
        newPin[index] = '';
      } else if (index > 0) {
        newPin[index - 1] = '';
        inputRefs.current[index - 1]?.focus();
      }

      setPin(newPin);
    }
  };

  /* ================= VERIFY PIN ================= */
  const handlePinSubmit = async () => {
    if (pin.includes('')) {
      return Alert.alert('Error', 'Enter all 4 digits');
    }

    try {
      const token = await AsyncStorage.getItem('jwt_token');

      if (!token) {
        handleSessionExpired();
        return;
      }

      const payload = {
        pin: pin.join(''),
        AgentCode: agentCode,
        DeviceId: deviceId,
      };

      await axios.post(`${BASE_URL}/api/user/verify-pin`, payload, {
        headers: { Authorization: `Bearer ${token}` },
      });

      // SUCCESS
      setPin(['', '', '', '']);
      animatedScales.forEach(v => v.setValue(0));

      navigation.replace('Offerscreen');
    } catch (err) {
      const status = err?.response?.status;
      const message = err?.response?.data?.message;

      console.log('Verify PIN Error:', status, message);

      // ❌ WRONG PIN
      if (
        message?.toLowerCase().includes('pin') ||
        message?.toLowerCase().includes('incorrect')
      ) {
        Alert.alert('Incorrect PIN', 'Incorrect PIN please try again');

        setPin(['', '', '', '']);
        animatedScales.forEach(v => v.setValue(0));
        inputRefs.current[0]?.focus();

        return;
      }

      // 🔐 SESSION EXPIRED
      if (status === 401 || status === 403) {
        handleSessionExpired();
        return;
      }                         

      // 🔎 USER NOT FOUND
      if (
        status === 404 ||
        message?.toLowerCase().includes('not found')
      ) {
        await AsyncStorage.multiRemove([
          'jwt_token',
          'saved_agent_code',
          'saved_device_id',
        ]);

        Alert.alert('Session Expired', 'Please login again');

        navigation.reset({
          index: 0,
          routes: [{ name: 'LoginScreen' }],
        });

        return;
      }

      Alert.alert('Error', message || 'Something went wrong');
    }
  };

  /* ================= FORGOT PIN ================= */
  const handleForgotPin = async () => {
    Alert.alert('Forgot PIN', 'Your existing PIN will be deleted. Continue?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Yes',
        onPress: async () => {
          try {
            const token = await AsyncStorage.getItem('jwt_token');

            if (!token) {
              handleSessionExpired();
              return;
            }

            const payload = {
              AgentCode: agentCode,
              DeviceId: deviceId,
            };

            await axios.post(`${BASE_URL}/api/user/delete-pin`, payload, {
              headers: { Authorization: `Bearer ${token}` },
            });

            setPin(['', '', '', '']);
            animatedScales.forEach(v => v.setValue(0));

            navigation.replace('CreatePinScreen');
          } catch (err) {
            const status = err?.response?.status;

            if (status === 401 || status === 403) {
              handleSessionExpired();
              return;
            }

            Alert.alert(
              'Error',
              err?.response?.data?.message || 'Failed to reset PIN',
            );
          }
        },
      },
    ]);
  };

  return (
    <ImageBackground
      source={require('../Images/bgimage.jpg')}
      style={styles.bg}
    >
      <SafeAreaView style={styles.container}>
        <Text style={styles.title}>Enter PIN</Text>

        <View style={styles.pinRow}>
          {pin.map((digit, index) => (
            <View key={index} style={styles.inputWrapper}>
              <Animated.View
                style={[
                  styles.circleBackground,
                  {
                    transform: [{ scale: animatedScales[index] }],
                    opacity: animatedScales[index],
                  },
                ]}
              />

              <TextInput
                ref={ref => (inputRefs.current[index] = ref)}
                style={styles.pinInput}
                keyboardType="number-pad"
                maxLength={1}
                value={digit}
                secureTextEntry
                selectionColor="#000"
                cursorColor="#000"
                onChangeText={t => handleChange(t, index)}
                onKeyPress={e => handleKeyPress(e, index)}
                autoFocus={index === 0}
              />
            </View>
          ))}
        </View>

        <TouchableOpacity style={styles.loginButton} onPress={handlePinSubmit}>
          <Text style={styles.loginText}>Continue</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={handleForgotPin}>
          <Text style={styles.forgotText}>Forgot PIN?</Text>
        </TouchableOpacity>
      </SafeAreaView>
    </ImageBackground>
  );
};

const BOX = rW(16);

const styles = StyleSheet.create({
  bg: { flex: 1, width, height },

  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: rW(5),
  },

  title: {
    fontSize: rF(28),
    fontWeight: 'bold',
    marginBottom: rH(5),
    color: '#000',
  },

  pinRow: {
    flexDirection: 'row',
    width: rW(70),
    justifyContent: 'space-between',
    marginBottom: rH(4),
  },

  inputWrapper: {
    width: BOX,
    height: BOX,
    alignItems: 'center',
    justifyContent: 'center',
  },

  circleBackground: {
    position: 'absolute',
    width: BOX,
    height: BOX,
    backgroundColor: '#fff',
    borderRadius: 20,
    opacity: 0.3,
  },

  pinInput: {
    width: BOX * 0.9,
    height: BOX * 0.9,
    backgroundColor: 'rgba(0,0,0,0.05)',
    borderWidth: 2,
    borderColor: '#000',
    fontSize: rF(30),
    textAlign: 'center',
    color: '#000',
  },

  loginButton: {
    backgroundColor: '#007bff',
    paddingVertical: rH(1.5),
    paddingHorizontal: rW(20),
    borderRadius: 10,
    marginTop: rH(2),
  },

  loginText: {
    color: '#fff',
    fontSize: rF(17),
    fontWeight: 'bold',
  },

  forgotText: {
    marginTop: rH(2),
    color: '#007bff',
    fontSize: rF(15),
    fontWeight: '600',
  },
});

export default EnterScreen;