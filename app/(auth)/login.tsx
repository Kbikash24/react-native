import BackButton from '@/components/BackButton'
import ScreenWrapper from '@/components/ScreenWrapper'
import Typo from '@/components/Typo'
import { colors, spacingX, spacingY } from '@/constants/theme'
import { useRouter } from 'expo-router'
import { EnvelopeSimple, Keyhole } from 'phosphor-react-native'
import React, { useState } from 'react'
import { ActivityIndicator, Alert, Image, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native'
import { useAuth } from '../../lib/AuthContext'


const Login = () => {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const { login, signInWithGoogle } = useAuth();
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  
  const handleLogin = async () => {
    try {
      await login(email, password);
      router.replace("/(tabs)"); // Navigate to home screen on success
    } catch (error: any) {
      Alert.alert('Login Error', error.message);
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      setLoading(true);
      await signInWithGoogle();
      router.replace("/(tabs)"); // Navigate to home screen on success
    } catch (error: any) {
      Alert.alert('Google Sign-In Error', error.message);
    } finally {
      setLoading(false);
    }
  };
  


    // Placeholder for forgot password functionality
  const handleForgotPassword = () => {
    Alert.alert('Forgot Password', 'Password reset functionality not yet implemented.');
  };
  return (
    <ScreenWrapper>
      <View style={styles.container}>
        <BackButton iconSize={28} />
        
        <View style={styles.header}>
          <Typo size={32} fontWeight={"700"}>Welcome</Typo>
          <Typo size={32} fontWeight={"700"}>Back</Typo>
          <Typo size={14} fontWeight={"400"} style={styles.subtitle}>Sign in to continue</Typo>
        </View>

        {/* Form Section */}
        <View style={styles.form}>
          <View style={styles.inputWrapper}>
            <EnvelopeSimple size={22} color={colors.neutral500} weight="regular" />
            <TextInput
              style={styles.inputText}
              placeholder="Username@gmail.com"
              placeholderTextColor={colors.neutral500}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              editable={!loading}
            />
          </View>

          <View style={styles.inputWrapper}>
            <Keyhole size={22} color={colors.neutral500} weight="regular" />
            <TextInput
              style={styles.inputText}
              placeholder="Password"
              placeholderTextColor={colors.neutral500}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              editable={!loading}
            />
          </View>
          
          <TouchableOpacity onPress={handleForgotPassword} disabled={loading}>
            <Typo size={13} fontWeight={"500"} style={styles.forgotPassword}>Forgot Password?</Typo>
          </TouchableOpacity>
        </View>

        {/* Social Login */}
        <View style={styles.socialSection}>
          <TouchableOpacity 
            style={styles.googleButton}
            onPress={handleGoogleSignIn}
            disabled={loading}
          >
            <Image 
              source={require('@/assets/images/google.png')} 
              style={styles.googleIcon}
              resizeMode="contain"
            />
            <Typo size={16} fontWeight={"600"} style={{color: colors.white}}>
              Sign in with Google
            </Typo>
          </TouchableOpacity>
        </View>

        {/* Footer Section */}  
        <View style={styles.footer}>
          <View style={styles.signupContainer}>
            <Typo size={13} fontWeight={"400"} style={{color: colors.neutral600}}>I am a new user. </Typo>
            <TouchableOpacity onPress={() => { router.push('/(auth)/register'); }} disabled={loading}>
              <Typo size={13} fontWeight={"700"} style={{color: colors.primary}} >Sign Up</Typo>
            </TouchableOpacity>
          </View>

          {/* Login Button */}
          <TouchableOpacity 
            style={styles.loginButton}
            onPress={handleLogin}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Typo size={16} fontWeight={"700"} style={{color: colors.white}}>Login</Typo>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </ScreenWrapper>    
  )
}

export default Login

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: spacingX._30,
  
  },
  header: {
    marginTop: spacingY._20,
    marginBottom: spacingY._40,
  },
  subtitle: {
    color: colors.neutral500,
    marginTop: 8,
  },
  form: {
    gap: spacingY._15,
  },
  inputWrapper: {
    height: 50,
    backgroundColor: colors.neutral800,
    borderRadius: 8,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.neutral700,
  },
  inputText: {
    flex: 1,
    fontSize: 14,
    color: colors.text,
    paddingVertical: 0,
    marginLeft: 8,
  },
  input: {
    height: 50,
    backgroundColor: colors.neutral800,
    borderRadius: 8,
    paddingHorizontal: 14,
    fontSize: 14,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.neutral700,
  },
  forgotPassword: {
    textAlign: "right",
    color: colors.neutral400,
    marginTop: 4,
  },
  socialSection: {
    marginTop: spacingY._30,
  },
  googleButton: {
    height: 50,
    backgroundColor: colors.primary,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  googleIcon: {
    width: 24,
    height: 24,
  },
  footer: {
    marginTop: 'auto',
    marginBottom: spacingY._20,
    gap: spacingY._15,
  },
  signupContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loginButton: {
    height: 52,
    backgroundColor: colors.primary,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
});