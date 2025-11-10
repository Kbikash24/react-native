import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface UserState {
  uid: string;
  displayName: string;
  email: string;
  phoneNumber: string;
  photoURL: string | null;
  isAuthenticated: boolean;
  loading: boolean;
  error: string | null;
  token: string | null;
  // Additional user profile data
  createdAt?: string;
  lastLogin?: string;
  accountType?: 'Student' | 'Admin' | 'Teacher';
}

const initialState: UserState = {
  uid: '',
  displayName: '',
  email: '',
  phoneNumber: '',
  photoURL: null,
  isAuthenticated: false,
  loading: false,
  error: null,
  token: null,
};

const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.loading = action.payload;
      state.error = null;
    },
    
    setError: (state, action: PayloadAction<string>) => {
      state.error = action.payload;
      state.loading = false;
    },
    
    setUser: (state, action: PayloadAction<Partial<UserState>>) => {
      const userData = action.payload;
      
      // Update all user fields
      Object.keys(userData).forEach(key => {
        if (userData[key as keyof UserState] !== undefined) {
          (state as any)[key] = userData[key as keyof UserState];
        }
      });
      
      state.isAuthenticated = true;
      state.loading = false;
      state.error = null;
      
      // Persist user data to AsyncStorage
      AsyncStorage.setItem('userData', JSON.stringify(state));
    },
    
    updateUserProfile: (state, action: PayloadAction<Partial<UserState>>) => {
      const updates = action.payload;
      
      Object.keys(updates).forEach(key => {
        if (updates[key as keyof UserState] !== undefined) {
          (state as any)[key] = updates[key as keyof UserState];
        }
      });
      
      // Persist updated data
      AsyncStorage.setItem('userData', JSON.stringify(state));
    },
    
    logoutUser: (state) => {
      // Reset to initial state
      Object.assign(state, initialState);
      
      // Clear AsyncStorage
      AsyncStorage.multiRemove(['userData', 'userToken', 'refreshToken']);
    },
    
    loadUserFromStorage: (state, action: PayloadAction<UserState>) => {
      // Load user data from AsyncStorage (called on app startup)
      Object.assign(state, action.payload);
    },
  },
});

export const {
  setLoading,
  setError,
  setUser,
  updateUserProfile,
  logoutUser,
  loadUserFromStorage,
} = userSlice.actions;

export default userSlice.reducer;