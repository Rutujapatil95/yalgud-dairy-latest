// // import React, { useState, useEffect } from 'react';
// // import {
// //   View,
// //   Text,
// //   TextInput,
// //   TouchableOpacity,
// //   StyleSheet,
// //   SafeAreaView,
// //   Image,
// //   KeyboardAvoidingView,
// //   Platform,
// //   Dimensions,
// //   StatusBar,
// //   ScrollView,
// //   ActivityIndicator,
// //   Alert,
// // } from 'react-native';

// // import AsyncStorage from '@react-native-async-storage/async-storage';
// // import axios from 'axios';
// // import { useNavigation } from '@react-navigation/native';
// // import DeviceInfo from 'react-native-device-info';

// // // const BASE_URL = 'http://192.168.1.4:8002';

// // import { BASE_URL } from '@env';

// // const { width, height } = Dimensions.get('window');
// // const scale = size => (width / 375) * size;
// // const verticalScale = size => (height / 812) * size;
// // const moderateScale = (size, factor = 0.5) =>
// //   size + (scale(size) - size) * factor;

// // const LoginScreen = () => {
// //   const navigation = useNavigation();
// //   const [agentCode, setAgentCode] = useState('');
// //   const [loading, setLoading] = useState(false);

// //   useEffect(() => {
// //     const checkSavedLogin = async () => {
// //       try {
// //         const savedToken = await AsyncStorage.getItem('jwt_token');

// //         if (savedToken) {
// //           console.log(' Auto Login → JWT Found:', savedToken);

// //           navigation.reset({
// //             index: 0,
// //             routes: [{ name: 'EnterScreen' }],
// //           });
// //         }
// //       } catch (error) {
// //         console.log('Check Auto Login Error:', error);
// //       }
// //     };

// //     checkSavedLogin();
// //   }, []);

// //   const handleSubmit = async () => {
// //     if (!agentCode.trim()) {
// //       Alert.alert('Error', 'Please enter your agent code.');
// //       return;
// //     }

// //     setLoading(true);

// //     try {
// //       const deviceId = await DeviceInfo.getUniqueId();

// //       const payload = {
// //         agentCode: String(agentCode),
// //         deviceId: String(deviceId),
// //       };

// //       console.log(' Sending Payload:', payload);

// //       const response = await axios.post(
// //         `${BASE_URL}/api/agent/login`,
// //         payload,
// //         { headers: { 'Content-Type': 'application/json' } },
// //       );

// //       console.log(' API Response:', response.data);

// //       if (response.data.success) {
// //         const agentData = response.data.data;
// //         const jwtToken = response.data.token;

// //         await AsyncStorage.setItem('jwt_token', jwtToken);

// //         await AsyncStorage.setItem('saved_agent_code', String(agentCode));
// //         await AsyncStorage.setItem('saved_device_id', String(deviceId));
// //         await AsyncStorage.setItem(
// //           'Phone',
// //           agentData.Phone ? String(agentData.Phone) : '',
// //         );
// //         await AsyncStorage.setItem(
// //           'EntryNo',
// //           agentData.EntryNo ? String(agentData.EntryNo) : '',
// //         );

// //         await AsyncStorage.setItem('deptCode', String(agentData.DeptCode));
// //         await AsyncStorage.setItem(
// //           'SalesRouteCode',
// //           String(agentData.SalesRouteCode),
// //         );
// //         await AsyncStorage.setItem('BankCode', String(agentData.BankCode));
// //         await AsyncStorage.setItem('AgentType', String(agentData.AgentType));
// //         await AsyncStorage.setItem('agentId', String(agentData.agentId));

// //         await AsyncStorage.setItem('MobileNo', String(agentData.MobileNo));

// //         await AsyncStorage.setItem('agentData', JSON.stringify(agentData));

// //         console.log('📌 Saved to AsyncStorage:');
// //         console.log('MobileNo =', agentData.MobileNo);

// //         Alert.alert('Success', 'Login Successful', [
// //           {
// //             text: 'OK',
// //             onPress: () =>
// //               navigation.reset({
// //                 index: 0,
// //                 routes: [
// //                   { name: 'CreatePinScreen', params: { agentCode, deviceId } },
// //                 ],
// //               }),
// //           },
// //         ]);
// //       } else {
// //         Alert.alert('Error', response.data.message);
// //       }
// //     } catch (error) {
// //       console.log('❌ API Error:', error);
// //       Alert.alert(
// //         'Server Error',
// //         error?.response?.data?.message || 'Something went wrong',
// //       );
// //     } finally {
// //       setLoading(false);
// //     }
// //   };

// //   return (
// //     <SafeAreaView style={styles.safeArea}>
// //       <StatusBar backgroundColor="#fff" barStyle="dark-content" />

// //       <KeyboardAvoidingView
// //         style={{ flex: 1 }}
// //         behavior={Platform.OS === 'ios' ? 'padding' : undefined}
// //       >
// //         <ScrollView
// //           contentContainerStyle={styles.scrollContainer}
// //           showsVerticalScrollIndicator={false}
// //           keyboardShouldPersistTaps="handled"
// //         >
// //           <Image
// //             source={require('../Images/headerimage.jpg')}
// //             style={styles.headerImage}
// //             resizeMode="cover"
// //           />

// //           <View style={styles.innerContainer}>
// //             <Image
// //               source={require('../Images/logoto.png')}
// //               style={styles.logo}
// //               resizeMode="contain"
// //             />

// //             <Text style={styles.label}>Agent Code</Text>

// //             <TextInput
// //               placeholder="Enter your agent code"
// //               value={agentCode}
// //               onChangeText={setAgentCode}
// //               style={styles.input}
// //               keyboardType="numeric"
// //               placeholderTextColor="#999"
// //             />

// //             <TouchableOpacity
// //               onPress={handleSubmit}
// //               disabled={loading}
// //               style={styles.submitBtn}
// //             >
// //               {loading ? (
// //                 <ActivityIndicator size="small" color="#fff" />
// //               ) : (
// //                 <Text style={styles.submitText}>Submit</Text>
// //               )}
// //             </TouchableOpacity>
// //           </View>

// //           <Image
// //             source={require('../Images/footerimage.png')}
// //             style={styles.footerImage}
// //             resizeMode="cover"
// //           />
// //         </ScrollView>
// //       </KeyboardAvoidingView>
// //     </SafeAreaView>
// //   );
// // };

// // const styles = StyleSheet.create({
// //   safeArea: { flex: 1, backgroundColor: '#fff' },
// //   scrollContainer: { flexGrow: 1, justifyContent: 'space-between' },
// //   headerImage: { width: '100%', height: verticalScale(180) },
// //   innerContainer: {
// //     width: '100%',
// //     alignItems: 'center',
// //     paddingHorizontal: width * 0.08,
// //     marginTop: verticalScale(20),
// //   },
// //   logo: {
// //     width: width * 0.35,
// //     height: width * 0.35,
// //     marginBottom: verticalScale(20),
// //   },
// //   label: {
// //     alignSelf: 'flex-start',
// //     fontSize: moderateScale(17),
// //     fontWeight: '600',
// //     color: '#000',
// //     marginBottom: verticalScale(8),
// //   },
// //   input: {
// //     width: '100%',
// //     height: verticalScale(50),
// //     borderWidth: 1.5,
// //     borderColor: '#056BF1',
// //     borderRadius: 8,
// //     paddingHorizontal: scale(15),
// //     fontSize: moderateScale(18),
// //     color: '#000',
// //     backgroundColor: '#F8F9FF',
// //     marginBottom: verticalScale(20),
// //   },
// //   submitBtn: {
// //     width: '100%',
// //     backgroundColor: '#056BF1',
// //     height: verticalScale(48),
// //     borderRadius: 10,
// //     justifyContent: 'center',
// //     alignItems: 'center',
// //     elevation: 5,
// //   },
// //   submitText: {
// //     color: '#fff',
// //     fontSize: moderateScale(18),
// //     fontWeight: '700',
// //   },
// //   footerImage: {
// //     width: '100%',
// //     height: verticalScale(150),
// //     marginTop: verticalScale(30),
// //   },
// // });

// // export default LoginScreen;

// import React, { useState, useEffect } from 'react';
// import {
//   View,
//   Text,
//   TextInput,
//   TouchableOpacity,
//   StyleSheet,
//   SafeAreaView,
//   Image,
//   KeyboardAvoidingView,
//   Platform,
//   Dimensions,
//   StatusBar,
//   ScrollView,
//   ActivityIndicator,
// } from 'react-native';

// import AsyncStorage from '@react-native-async-storage/async-storage';
// import api from '../services/api';
// import { useNavigation } from '@react-navigation/native';
// import DeviceInfo from 'react-native-device-info';
// import Toast from 'react-native-toast-message';

// import { BASE_URL } from '@env';

// const { width, height } = Dimensions.get('window');

// const scale = size => (width / 375) * size;

// const verticalScale = size => (height / 812) * size;

// const moderateScale = (size, factor = 0.5) =>
//   size + (scale(size) - size) * factor;

// const LoginScreen = () => {
//   const navigation = useNavigation();

//   const [agentCode, setAgentCode] = useState('');

//   const [loading, setLoading] = useState(false);


//   useEffect(() => {
//     checkSavedLogin();
//   }, []);

// const checkSavedLogin = async () => {
//   try {
//     const savedToken = await AsyncStorage.getItem('jwt_token');
//     const otpVerified = await AsyncStorage.getItem('otp_verified');
    

//     console.log('JWT:', savedToken);
//     console.log('OTP Verified:', otpVerified);

//     if (savedToken && otpVerified === 'true') {
//       navigation.reset({
//         index: 0,
//         routes: [{ name: 'EnterScreen' }],
//       });
//     }
//   } catch (error) {
//     console.log('Check Auto Login Error:', error);
//   }
// };

//   const handleSubmit = async () => {
//     if (!agentCode.trim()) {
//       Toast.show({
//         type: 'error',
//         text1: 'Please enter your agent code',
//         visibilityTime: 2000,
//       });

//       return;
//     }

//     setLoading(true);

//     try {
//       const deviceId = await DeviceInfo.getUniqueId();

//       const payload = {
//         agentCode: String(agentCode),
//         deviceId: String(deviceId),
//       };

//       console.log('BASE_URL:', BASE_URL);

//       console.log('PAYLOAD:', payload);

//       const response = await api.post(`${BASE_URL}/api/agent/login`, payload, {
//         headers: {
//           'Content-Type': 'application/json',
//         },

//         timeout: 15000,
//       });

//       console.log('LOGIN RESPONSE:', response.data);

//       if (response.data.success) {
//         const agentData = response.data.data;

//         const jwtToken = response.data.token;

//         // await AsyncStorage.setItem('jwt_token', String(jwtToken));

//         await AsyncStorage.setItem('saved_agent_code', String(agentCode));

//         await AsyncStorage.setItem('saved_device_id', String(deviceId));

//         await AsyncStorage.setItem(
//           'Phone',
//           agentData.Phone ? String(agentData.Phone) : '',
//         );

//         await AsyncStorage.setItem(
//           'EntryNo',
//           agentData.EntryNo ? String(agentData.EntryNo) : '',
//         );

//         // Save deptCode - use fallback if not available
//         const deptCode =
//           agentData.DeptCode || agentData.deptCode || agentData.DeptCode || '3';
//         console.log(
//           '💾 Saving deptCode to AsyncStorage:',
//           deptCode,
//           'from agentData:',
//           agentData.DeptCode,
//         );
//         await AsyncStorage.setItem('deptCode', String(deptCode));

//         await AsyncStorage.setItem(
//           'SalesRouteCode',
//           String(agentData.SalesRouteCode || ''),
//         );

//         await AsyncStorage.setItem(
//           'BankCode',
//           String(agentData.BankCode || ''),
//         );

//         await AsyncStorage.setItem(
//           'AgentType',
//           String(agentData.AgentType || ''),
//         );

//         await AsyncStorage.setItem('agentId', String(agentData.agentId || ''));

//         await AsyncStorage.setItem(
//           'MobileNo',
//           String(agentData.MobileNo || ''),
//         );

//         await AsyncStorage.setItem('agentData', JSON.stringify(agentData));

//         Toast.show({
//           type: 'success',
//           text1: 'Login Successful',
//           visibilityTime: 2000,
//         });

//         setTimeout(() => {
//           navigation.reset({
//             index: 0,
//             routes: [
//               {
//                 name: 'WhatsAppPhoneSelection',
//                 params: {
//                   agentCode,
//                   agentData,
//                   jwtToken,
//                 },
//               },
//             ],
//           });
//         }, 1500);
//       } else {
//         Toast.show({
//           type: 'error',
//           text1: response.data.message || 'Login Failed',
//           visibilityTime: 3000,
//         });
//       }
//     } catch (error) {
//       console.log('FULL LOGIN ERROR:', JSON.stringify(error, null, 2));

//       if (error.response) {
//         Toast.show({
//           type: 'error',
//           text1: error.response.data?.message || 'Server Error',
//           visibilityTime: 4000,
//         });
//       } else if (error.request) {
//         Toast.show({
//           type: 'error',
//           text1: 'Cannot connect to backend server',
//           visibilityTime: 4000,
//         });
//       } else {
//         Toast.show({
//           type: 'error',
//           text1: error.message,
//           visibilityTime: 4000,
//         });
//       }
//     } finally {
//       setLoading(false);
//     }
//   };

//   return (
//     <SafeAreaView style={styles.safeArea}>
//       <StatusBar backgroundColor="#fff" barStyle="dark-content" />

//       <KeyboardAvoidingView
//         style={{ flex: 1 }}
//         behavior={Platform.OS === 'ios' ? 'padding' : undefined}
//       >
//         <ScrollView
//           contentContainerStyle={styles.scrollContainer}
//           showsVerticalScrollIndicator={false}
//           keyboardShouldPersistTaps="handled"
//         >
//           <Image
//             source={require('../Images/headerimage.jpg')}
//             style={styles.headerImage}
//             resizeMode="cover"
//           />

//           <View style={styles.innerContainer}>
//             <Image
//               source={require('../Images/logoto.png')}
//               style={styles.logo}
//               resizeMode="contain"
//             />

//             <Text style={styles.label}>Agent Code</Text>

//             <TextInput
//               placeholder="Enter your agent code"
//               value={agentCode}
//               onChangeText={setAgentCode}
//               style={styles.input}
//               keyboardType="numeric"
//               placeholderTextColor="#999"
//             />

//             <TouchableOpacity
//               onPress={handleSubmit}
//               disabled={loading}
//               style={styles.submitBtn}
//             >
//               {loading ? (
//                 <ActivityIndicator size="small" color="#fff" />
//               ) : (
//                 <Text style={styles.submitText}>Submit</Text>
//               )}
//             </TouchableOpacity>
//           </View>

//           <Image
//             source={require('../Images/footerimage.png')}
//             style={styles.footerImage}
//             resizeMode="cover"
//           />
//         </ScrollView>
//       </KeyboardAvoidingView>
//     </SafeAreaView>
//   );
// };

// const styles = StyleSheet.create({
//   safeArea: {
//     flex: 1,
//     backgroundColor: '#fff',
//   },

//   scrollContainer: {
//     flexGrow: 1,
//     justifyContent: 'space-between',
//   },

//   headerImage: {
//     width: '100%',
//     height: verticalScale(180),
//   },

//   innerContainer: {
//     width: '100%',
//     alignItems: 'center',
//     paddingHorizontal: width * 0.08,
//     marginTop: verticalScale(20),
//   },

//   logo: {
//     width: width * 0.35,
//     height: width * 0.35,
//     marginBottom: verticalScale(20),
//   },

//   label: {
//     alignSelf: 'flex-start',
//     fontSize: moderateScale(17),
//     fontWeight: '600',
//     color: '#000',
//     marginBottom: verticalScale(8),
//   },

//   input: {
//     width: '100%',
//     height: verticalScale(50),
//     borderWidth: 1.5,
//     borderColor: '#056BF1',
//     borderRadius: 8,
//     paddingHorizontal: scale(15),
//     fontSize: moderateScale(18),
//     color: '#000',
//     backgroundColor: '#F8F9FF',
//     marginBottom: verticalScale(20),
//   },

//   submitBtn: {
//     width: '100%',
//     backgroundColor: '#056BF1',
//     height: verticalScale(48),
//     borderRadius: 10,
//     justifyContent: 'center',
//     alignItems: 'center',
//     elevation: 5,
//   },

//   submitText: {
//     color: '#fff',
//     fontSize: moderateScale(18),
//     fontWeight: '700',
//   },

//   footerImage: {
//     width: '100%',
//     height: verticalScale(150),
//     marginTop: verticalScale(30),
//   },
// });

// export default LoginScreen;








































// import React, { useState, useEffect } from 'react';
// import {
//   View,
//   Text,
//   TextInput,
//   TouchableOpacity,
//   StyleSheet,
//   SafeAreaView,
//   Image,
//   KeyboardAvoidingView,
//   Platform,
//   Dimensions,
//   StatusBar,
//   ScrollView,
//   ActivityIndicator,
//   Alert,
// } from 'react-native';

// import AsyncStorage from '@react-native-async-storage/async-storage';
// import axios from 'axios';
// import { useNavigation } from '@react-navigation/native';
// import DeviceInfo from 'react-native-device-info';

// // const BASE_URL = 'http://192.168.1.4:8002';

// import { BASE_URL } from '@env';

// const { width, height } = Dimensions.get('window');
// const scale = size => (width / 375) * size;
// const verticalScale = size => (height / 812) * size;
// const moderateScale = (size, factor = 0.5) =>
//   size + (scale(size) - size) * factor;

// const LoginScreen = () => {
//   const navigation = useNavigation();
//   const [agentCode, setAgentCode] = useState('');
//   const [loading, setLoading] = useState(false);

//   useEffect(() => {
//     const checkSavedLogin = async () => {
//       try {
//         const savedToken = await AsyncStorage.getItem('jwt_token');

//         if (savedToken) {
//           console.log(' Auto Login → JWT Found:', savedToken);

//           navigation.reset({
//             index: 0,
//             routes: [{ name: 'EnterScreen' }],
//           });
//         }
//       } catch (error) {
//         console.log('Check Auto Login Error:', error);
//       }
//     };

//     checkSavedLogin();
//   }, []);

//   const handleSubmit = async () => {
//     if (!agentCode.trim()) {
//       Alert.alert('Error', 'Please enter your agent code.');
//       return;
//     }

//     setLoading(true);

//     try {
//       const deviceId = await DeviceInfo.getUniqueId();

//       const payload = {
//         agentCode: String(agentCode),
//         deviceId: String(deviceId),
//       };

//       console.log(' Sending Payload:', payload);

//       const response = await axios.post(
//         `${BASE_URL}/api/agent/login`,
//         payload,
//         { headers: { 'Content-Type': 'application/json' } },
//       );

//       console.log(' API Response:', response.data);

//       if (response.data.success) {
//         const agentData = response.data.data;
//         const jwtToken = response.data.token;

//         await AsyncStorage.setItem('jwt_token', jwtToken);

//         await AsyncStorage.setItem('saved_agent_code', String(agentCode));
//         await AsyncStorage.setItem('saved_device_id', String(deviceId));
//         await AsyncStorage.setItem(
//           'Phone',
//           agentData.Phone ? String(agentData.Phone) : '',
//         );
//         await AsyncStorage.setItem(                    
//           'EntryNo',
//           agentData.EntryNo ? String(agentData.EntryNo) : '',
//         );

//         await AsyncStorage.setItem('deptCode', String(agentData.DeptCode));
//         await AsyncStorage.setItem(
//           'SalesRouteCode',
//           String(agentData.SalesRouteCode),
//         );
//         await AsyncStorage.setItem('BankCode', String(agentData.BankCode));
//         await AsyncStorage.setItem('AgentType', String(agentData.AgentType));
//         await AsyncStorage.setItem('agentId', String(agentData.agentId));

//         await AsyncStorage.setItem('MobileNo', String(agentData.MobileNo));

//         await AsyncStorage.setItem('agentData', JSON.stringify(agentData));

//         console.log('📌 Saved to AsyncStorage:');
//         console.log('MobileNo =', agentData.MobileNo);

//         Alert.alert('Success', 'Login Successful', [
//           {
//             text: 'OK',
//             onPress: () =>
//               navigation.reset({
//                 index: 0,
//                 routes: [
//                   { name: 'CreatePinScreen', params: { agentCode, deviceId } },
//                 ],
//               }),
//           },
//         ]);
//       } else {
//         Alert.alert('Error', response.data.message);
//       }
//     } catch (error) {
//       console.log('❌ API Error:', error);
//       Alert.alert(
//         'Server Error',
//         error?.response?.data?.message || 'Something went wrong',
//       );
//     } finally {
//       setLoading(false);
//     }
//   };

//   return (
//     <SafeAreaView style={styles.safeArea}>
//       <StatusBar backgroundColor="#fff" barStyle="dark-content" />

//       <KeyboardAvoidingView
//         style={{ flex: 1 }}
//         behavior={Platform.OS === 'ios' ? 'padding' : undefined}
//       >
//         <ScrollView
//           contentContainerStyle={styles.scrollContainer}
//           showsVerticalScrollIndicator={false}
//           keyboardShouldPersistTaps="handled"
//         >
//           <Image
//             source={require('../Images/headerimage.jpg')}
//             style={styles.headerImage}
//             resizeMode="cover"
//           />

//           <View style={styles.innerContainer}>
//             <Image
//               source={require('../Images/logoto.png')}
//               style={styles.logo}
//               resizeMode="contain"
//             />

//             <Text style={styles.label}>Agent Code</Text>

//             <TextInput
//               placeholder="Enter your agent code"
//               value={agentCode}
//               onChangeText={setAgentCode}
//               style={styles.input}
//               keyboardType="numeric"
//               placeholderTextColor="#999"
//             />

//             <TouchableOpacity
//               onPress={handleSubmit}
//               disabled={loading}
//               style={styles.submitBtn}
//             >
//               {loading ? (
//                 <ActivityIndicator size="small" color="#fff" />
//               ) : (
//                 <Text style={styles.submitText}>Submit</Text>
//               )}
//             </TouchableOpacity>
//           </View>

//           <Image
//             source={require('../Images/footerimage.png')}
//             style={styles.footerImage}
//             resizeMode="cover"
//           />
//         </ScrollView>
//       </KeyboardAvoidingView>
//     </SafeAreaView>
//   );
// };

// const styles = StyleSheet.create({
//   safeArea: { flex: 1, backgroundColor: '#fff' },
//   scrollContainer: { flexGrow: 1, justifyContent: 'space-between' },
//   headerImage: { width: '100%', height: verticalScale(180) },
//   innerContainer: {
//     width: '100%',
//     alignItems: 'center',
//     paddingHorizontal: width * 0.08,
//     marginTop: verticalScale(20),
//   },
//   logo: {
//     width: width * 0.35,
//     height: width * 0.35,
//     marginBottom: verticalScale(20),
//   },
//   label: {
//     alignSelf: 'flex-start',
//     fontSize: moderateScale(17),
//     fontWeight: '600',
//     color: '#000',
//     marginBottom: verticalScale(8),
//   },
//   input: {
//     width: '100%',
//     height: verticalScale(50),
//     borderWidth: 1.5,
//     borderColor: '#056BF1',
//     borderRadius: 8,
//     paddingHorizontal: scale(15),
//     fontSize: moderateScale(18),
//     color: '#000',
//     backgroundColor: '#F8F9FF',
//     marginBottom: verticalScale(20),
//   },
//   submitBtn: {
//     width: '100%',
//     backgroundColor: '#056BF1',
//     height: verticalScale(48),
//     borderRadius: 10,
//     justifyContent: 'center',
//     alignItems: 'center',
//     elevation: 5,
//   },
//   submitText: {
//     color: '#fff',
//     fontSize: moderateScale(18),
//     fontWeight: '700',
//   },
//   footerImage: {
//     width: '100%',
//     height: verticalScale(150),
//     marginTop: verticalScale(30),
//   },
// });

// export default LoginScreen;





































import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Image,
  KeyboardAvoidingView,
  Platform,
  Dimensions,
  StatusBar,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';

import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { useNavigation } from '@react-navigation/native';
import DeviceInfo from 'react-native-device-info';
import Toast from 'react-native-toast-message';   

import { BASE_URL } from '@env';

const { width, height } = Dimensions.get('window');
const scale = size => (width / 375) * size;
const verticalScale = size => (height / 812) * size;
const moderateScale = (size, factor = 0.5) =>
  size + (scale(size) - size) * factor;

const LoginScreen = () => {
  const navigation = useNavigation();
  const [agentCode, setAgentCode] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const checkSavedLogin = async () => {
      try {
        const savedToken = await AsyncStorage.getItem('jwt_token');

        if (savedToken) {
          navigation.reset({
            index: 0,
            routes: [{ name: 'EnterScreen' }],
          });
        }
      } catch (error) {
        console.log('Check Auto Login Error:', error);
      }
    };

    checkSavedLogin();
  }, []);

  const handleSubmit = async () => {
    if (!agentCode.trim()) {
      Toast.show({
        type: 'error',
        text1: 'Please enter your agent code',
        visibilityTime: 1000,
      });
      return;
    }

    setLoading(true);

    try {
      const deviceId = await DeviceInfo.getUniqueId();

      const payload = {
        agentCode: String(agentCode),
        deviceId: String(deviceId),
      };

      const response = await axios.post(
        `${BASE_URL}/api/agent/login`,
        payload,
        { headers: { 'Content-Type': 'application/json' } },
      );

      if (response.data.success) {
        const agentData = response.data.data;
        const jwtToken = response.data.token;

        await AsyncStorage.setItem('jwt_token', jwtToken);
        await AsyncStorage.setItem('saved_agent_code', String(agentCode));
        await AsyncStorage.setItem('saved_device_id', String(deviceId));
        await AsyncStorage.setItem(
          'Phone',
          agentData.Phone ? String(agentData.Phone) : '',
        );
        await AsyncStorage.setItem(
          'EntryNo',
          agentData.EntryNo ? String(agentData.EntryNo) : '',
        );
        await AsyncStorage.setItem('deptCode', String(agentData.DeptCode));
        await AsyncStorage.setItem(
          'SalesRouteCode',
          String(agentData.SalesRouteCode),
        );
        await AsyncStorage.setItem('BankCode', String(agentData.BankCode));
        await AsyncStorage.setItem('AgentType', String(agentData.AgentType));
        await AsyncStorage.setItem('agentId', String(agentData.agentId));
        await AsyncStorage.setItem('MobileNo', String(agentData.MobileNo));
        await AsyncStorage.setItem('agentData', JSON.stringify(agentData));

       
        Toast.show({
          type: 'success',
          text1: 'Login Successful',
          visibilityTime: 2000,
          autoHide: true,
        });

       
        setTimeout(() => {
          navigation.reset({
            index: 0,
            routes: [
              { name: 'CreatePinScreen', params: { agentCode, deviceId } },
            ],
          });
        }, 2000);

      } else {
        Toast.show({
          type: 'error',
          text1: response.data.message || 'Login Failed',
          visibilityTime: 1000,
        });
      }
    } catch (error) {
      Toast.show({
        type: 'error',
        text1:
          error?.response?.data?.message || 'Something went wrong',
        visibilityTime: 4000,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar backgroundColor="#fff" barStyle="dark-content" />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContainer}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Image
            source={require('../Images/headerimage.jpg')}
            style={styles.headerImage}
            resizeMode="cover"
          />

          <View style={styles.innerContainer}>
            <Image
              source={require('../Images/logoto.png')}
              style={styles.logo}
              resizeMode="contain"
            />

            <Text style={styles.label}>Agent Code</Text>

            <TextInput
              placeholder="Enter your agent code"
              value={agentCode}
              onChangeText={setAgentCode}
              style={styles.input}
              keyboardType="numeric"
              placeholderTextColor="#999"
            />

            <TouchableOpacity
              onPress={handleSubmit}
              disabled={loading}
              style={styles.submitBtn}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.submitText}>Submit</Text>
              )}
            </TouchableOpacity>
          </View>

          <Image
            source={require('../Images/footerimage.png')}
            style={styles.footerImage}
            resizeMode="cover"
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#fff' },
  scrollContainer: { flexGrow: 1, justifyContent: 'space-between' },
  headerImage: { width: '100%', height: verticalScale(180) },
  innerContainer: {
    width: '100%',
    alignItems: 'center',
    paddingHorizontal: width * 0.08,
    marginTop: verticalScale(20),
  },
  logo: {
    width: width * 0.35,
    height: width * 0.35,
    marginBottom: verticalScale(20),
  },
  label: {
    alignSelf: 'flex-start',
    fontSize: moderateScale(17),
    fontWeight: '600',
    color: '#000',
    marginBottom: verticalScale(8),
  },
  input: {
    width: '100%',
    height: verticalScale(50),
    borderWidth: 1.5,
    borderColor: '#056BF1',
    borderRadius: 8,
    paddingHorizontal: scale(15),
    fontSize: moderateScale(18),
    color: '#000',
    backgroundColor: '#F8F9FF',
    marginBottom: verticalScale(20),
  },
  submitBtn: {
    width: '100%',
    backgroundColor: '#056BF1',
    height: verticalScale(48),
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
  },
  submitText: {
    color: '#fff',
    fontSize: moderateScale(18),
    fontWeight: '700',
  },
  footerImage: {
    width: '100%',
    height: verticalScale(150),
    marginTop: verticalScale(30),
  },
});

export default LoginScreen;