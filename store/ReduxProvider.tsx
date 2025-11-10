import React, { useEffect } from 'react';
import { Provider } from 'react-redux';
import { store } from './index';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { loadUserFromStorage } from './slices/userSlice';

interface ReduxProviderProps {
  children: React.ReactNode;
}

export const ReduxProvider: React.FC<ReduxProviderProps> = ({ children }) => {
  useEffect(() => {
    // Load user data from AsyncStorage on app startup
    const loadStoredUserData = async () => {
      try {
        const storedUserData = await AsyncStorage.getItem('userData');
        if (storedUserData) {
          const userData = JSON.parse(storedUserData);
          store.dispatch(loadUserFromStorage(userData));
        }
      } catch (error) {
        console.error('Error loading user data from storage:', error);
      }
    };

    loadStoredUserData();
  }, []);

  return <Provider store={store}>{children}</Provider>;
};

export default ReduxProvider;