
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';

import {
  getAuth,
  signInWithPhoneNumber,
} from '@react-native-firebase/auth';

type Confirmation = {
  confirm: (code: string) => Promise<unknown>;
};

type Props = {
  onLoginSuccess: () => void;
};

const PhoneAuthScreen: React.FC<Props> = ({ onLoginSuccess }) => {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otp, setOtp] = useState('');
  const [confirmation, setConfirmation] =
    useState<Confirmation | null>(null);
  const [loading, setLoading] = useState(false);

  const sendOTP = async () => {
    const cleanedNumber = phoneNumber.replace(/\D/g, '');

    if (cleanedNumber.length !== 10) {
      Alert.alert('Invalid number', 'Enter a valid 10-digit mobile number.');
      return;
    }

    try {
      setLoading(true);

      const result = await signInWithPhoneNumber(
        getAuth(),
        `+91${cleanedNumber}`
    );

      setConfirmation(result);

      Alert.alert('OTP sent', 'Please check your phone for the OTP.');
    } catch (error: any) {
      console.log('OTP Error:', error);
      Alert.alert(
        'Unable to send OTP',
        error.message || 'Something went wrong. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const verifyOTP = async () => {
    if (!confirmation) return;

    if (!/^\d{6}$/.test(otp)) {
      Alert.alert('Invalid OTP', 'Please enter the 6-digit OTP.');
      return;
    }

    try {
      setLoading(true);

      await confirmation.confirm(otp);

      Alert.alert('Success', 'Your phone number is verified!');
      onLoginSuccess();
    } catch (error: any) {
      console.log('OTP Verification Error:', error);

      Alert.alert(
        'Verification failed',
        'The OTP is incorrect or has expired. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.content}>
        <Text style={styles.logo}>FindMyCrew</Text>

        <Text style={styles.title}>
          {confirmation ? 'Verify your number' : 'Welcome aboard'}
        </Text>

        <Text style={styles.subtitle}>
          {confirmation
            ? 'Enter the 6-digit verification code.'
            : 'Enter your mobile number to get started.'}
        </Text>

        {!confirmation ? (
          <>
            <View style={styles.phoneContainer}>
              <Text style={styles.countryCode}>🇮🇳 +91</Text>

              <TextInput
                style={styles.input}
                placeholder="Mobile number"
                placeholderTextColor="#777"
                keyboardType="phone-pad"
                maxLength={10}
                value={phoneNumber}
                onChangeText={setPhoneNumber}
              />
            </View>

            <TouchableOpacity
              style={styles.button}
              onPress={sendOTP}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#101010" />
              ) : (
                <Text style={styles.buttonText}>Send OTP</Text>
              )}
            </TouchableOpacity>
          </>
        ) : (
          <>
            <TextInput
              style={styles.otpInput}
              placeholder="------"
              placeholderTextColor="#777"
              keyboardType="number-pad"
              maxLength={6}
              value={otp}
              onChangeText={setOtp}
            />

            <TouchableOpacity
              style={styles.button}
              onPress={verifyOTP}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#101010" />
              ) : (
                <Text style={styles.buttonText}>Verify & Continue</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                setConfirmation(null);
                setOtp('');
              }}
              style={styles.backButton}
            >
              <Text style={styles.backText}>Change phone number</Text>
            </TouchableOpacity>
          </>
        )}

        <Text style={styles.footer}>
          Your location is shared only with people in your crew.
        </Text>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#101010',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  content: {
    width: '100%',
  },
  logo: {
    color: '#B7F34A',
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 45,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 30,
    fontWeight: '800',
    marginBottom: 10,
  },
  subtitle: {
    color: '#999999',
    fontSize: 15,
    marginBottom: 30,
    lineHeight: 23,
  },
  phoneContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#202020',
    borderRadius: 12,
    paddingHorizontal: 15,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#333333',
  },
  countryCode: {
    color: '#FFFFFF',
    fontSize: 16,
    marginRight: 12,
  },
  input: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 17,
    paddingVertical: 17,
  },
  otpInput: {
    backgroundColor: '#202020',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#333333',
    color: '#FFFFFF',
    fontSize: 25,
    letterSpacing: 12,
    textAlign: 'center',
    padding: 18,
    marginBottom: 20,
  },
  button: {
    backgroundColor: '#B7F34A',
    paddingVertical: 17,
    borderRadius: 12,
    alignItems: 'center',
  },
  buttonText: {
    color: '#101010',
    fontSize: 16,
    fontWeight: '800',
  },
  backButton: {
    alignItems: 'center',
    marginTop: 22,
  },
  backText: {
    color: '#B7F34A',
    fontSize: 14,
    fontWeight: '600',
  },
  footer: {
    color: '#777777',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 45,
    lineHeight: 19,
  },
});

export default PhoneAuthScreen;
