import { StyleSheet, Text, View, Image } from "react-native";
import React, { useEffect } from "react";
import { colors } from "@/constants/theme";
import { useRouter } from "expo-router";
import { useAuth } from "@/lib/AuthContext";
import { useSelector } from 'react-redux';
import { RootState } from '@/store';

const Index = () => {
  const router = useRouter();
  const { user, initializing } = useAuth();
  const userState = useSelector((state: RootState) => state.user);
  
  useEffect(() => {
    console.log('🔍 Index: Auth state check - initializing:', initializing, 'user:', !!user, 'redux auth:', userState.isAuthenticated, 'email:', userState.email);
    
    if (initializing) return; // Wait for auth to initialize
    
    setTimeout(() => {
      // Check both Firebase auth and Redux state for authentication
      const isAuthenticated = user && userState.isAuthenticated && userState.email;
      
      if (isAuthenticated) {
        console.log('✅ User is authenticated, navigating to tabs');
        router.replace("/(tabs)");
      } else {
        console.log('❌ User not authenticated, navigating to welcome');
        router.replace("/(auth)/welcome");
      }
    }, 2000);
  }, [user, initializing, userState.isAuthenticated, userState.email, router]);

  return (
    <View style={styles.container}>
     <Image 
     style={styles.logo} 
     resizeMode="contain"
     source={require('../assets/images/Logo (1).png')} />
    </View>
  );
};

export default Index;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.neutral900,
  },
  logo: {
    width: 200,
    height: 80,
  },
});