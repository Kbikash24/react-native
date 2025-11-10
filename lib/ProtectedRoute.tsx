import React, { useEffect } from 'react';
import { useAuth } from './AuthContext';
import { useRouter } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { useSelector } from 'react-redux';
import { RootState } from '@/store';

export const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, initializing } = useAuth();
  const userState = useSelector((state: RootState) => state.user);
  const router = useRouter();

  useEffect(() => {
    // Check authentication state
    const isAuthenticated = user && userState.isAuthenticated && userState.email;
    
    if (!initializing && !isAuthenticated) {
      console.log('🚫 ProtectedRoute: User not authenticated, redirecting to welcome');
      router.replace('/(auth)/welcome');
    }
  }, [user, userState.isAuthenticated, userState.email, initializing, router]);

  if (initializing || userState.loading) {
    // Show loading spinner while checking authentication
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  const isAuthenticated = user && userState.isAuthenticated && userState.email;
  
  if (!isAuthenticated) {
    // Return null while redirecting
    return null;
  }

  // If authenticated, render the children
  return <>{children}</>;
};