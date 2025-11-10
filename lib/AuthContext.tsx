import auth, { FirebaseAuthTypes } from '@react-native-firebase/auth';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { doCreateUserWithEmailAndPassword, doSignInWithEmailAndPassword, doSignOut } from './auth';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { useDispatch } from 'react-redux';
import { getUserOrganizations } from '../services/organizationService';
import { clearOrganizations, setOrganizations, setError as setOrgError, setLoading as setOrgLoading } from '../store/slices/organizationSlice';
import { clearTestSeries } from '../store/slices/testSeriesSlice';
import { logoutUser, setError, setLoading, setUser } from '../store/slices/userSlice';


GoogleSignin.configure({
  webClientId: '582546076-d0il49qv968a2vfgfejlorko3a45irlp.apps.googleusercontent.com',
});


interface AuthContextType {
  user: FirebaseAuthTypes.User | null;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  initializing: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUserState] = useState<FirebaseAuthTypes.User | null>(null);
  const [initializing, setInitializing] = useState(true);
  const dispatch = useDispatch();

  const signInWithGoogle = async () => {
    try {
      dispatch(setLoading(true));
      
      // Check if Play Services are available
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      
      // Get the users ID token
      const signInResult = await GoogleSignin.signIn();
    
      // Try the new style of google-sign in result, from v13+ of that module
      const idToken = signInResult.data?.idToken;
      console.log('ID Token:', idToken);
      
      if (!idToken) {
        throw new Error('No ID token found');
      }
    
      // Create a Google credential with the token
      const googleCredential = auth.GoogleAuthProvider.credential(idToken);
    
      // Sign-in the user with the credential
      const userCredential = await auth().signInWithCredential(googleCredential);
      
      console.log('✅ Google Sign-In successful');
      
      // Wait for Redux state to be updated by onAuthStateChanged
      // Get the ID token for API calls
      const token = await userCredential.user.getIdToken();
      
      // Prepare user data for Redux store
      const userData = {
        uid: userCredential.user.uid,
        displayName: userCredential.user.displayName || 'User',
        email: userCredential.user.email || '',
        phoneNumber: userCredential.user.phoneNumber || '',
        photoURL: userCredential.user.photoURL,
        token: token,
        lastLogin: new Date().toISOString(),
        isAuthenticated: true,
      };
      
      // Update Redux store immediately
      dispatch(setUser(userData));
      
      // Store token separately for API calls
      await AsyncStorage.setItem('userToken', token);
      
      console.log('✅ User authenticated and stored in Redux immediately:', userData.email);
    } catch (error) {
      console.error('Google Sign-In error:', error);
      dispatch(setError(error instanceof Error ? error.message : 'Google Sign-In failed'));
      throw error;
    } finally {
      dispatch(setLoading(false));
    }
  };

  // Listen for authentication state changes
  useEffect(() => {
    const unsubscribe = auth().onAuthStateChanged(async (firebaseUser) => {
      setUserState(firebaseUser);
      
      if (firebaseUser) {
        // User is signed in, update Redux store with real user data
        try {
          dispatch(setLoading(true));
          
          // Get the ID token for API calls
          const token = await firebaseUser.getIdToken();
          
          // Prepare user data for Redux store
          const userData = {
            uid: firebaseUser.uid,
            displayName: firebaseUser.displayName || 'User',
            email: firebaseUser.email || '',
            phoneNumber: firebaseUser.phoneNumber || '',
            photoURL: firebaseUser.photoURL,
            token: token,
            lastLogin: new Date().toISOString(),
            isAuthenticated: true,
          };
          
          // Update Redux store
          dispatch(setUser(userData));
          
          // Store token separately for API calls
          await AsyncStorage.setItem('userToken', token);
          
          console.log('✅ User authenticated and stored in Redux:', userData.email);
          
          // Fetch organization data after successful authentication
          try {
            dispatch(setOrgLoading(true));
            const organizations = await getUserOrganizations();
            dispatch(setOrganizations(organizations));
            console.log('✅ Organizations fetched and stored:', organizations.length);
          } catch (orgError) {
            console.error('❌ Failed to fetch organizations:', orgError);
            dispatch(setOrgError(orgError instanceof Error ? orgError.message : 'Failed to fetch organizations'));
          }
        } catch (error) {
          console.error('Error updating user data:', error);
          dispatch(setError('Failed to update user data'));
        } finally {
          dispatch(setLoading(false));
        }
      } else {
        // User is signed out, clear Redux store
        dispatch(logoutUser());
        dispatch(clearOrganizations());
        dispatch(clearTestSeries());
      }
      
      if (initializing) {
        setInitializing(false);
      }
    });
    return unsubscribe; // Cleanup on unmount
  }, [initializing, dispatch]);



  const register = async (email: string, password: string) => {
    try {
      dispatch(setLoading(true));
      const userCredential = await doCreateUserWithEmailAndPassword(email, password);
      
      // Update Redux state immediately to prevent race condition
      const token = await userCredential.user.getIdToken();
      
      const userData = {
        uid: userCredential.user.uid,
        displayName: userCredential.user.displayName || 'User',
        email: userCredential.user.email || '',
        phoneNumber: userCredential.user.phoneNumber || '',
        photoURL: userCredential.user.photoURL,
        token: token,
        lastLogin: new Date().toISOString(),
        isAuthenticated: true,
      };
      
      dispatch(setUser(userData));
      await AsyncStorage.setItem('userToken', token);
      
      console.log('✅ Registration successful and stored in Redux:', userData.email);
    } catch (error) {
      console.error(error);
      dispatch(setError(error instanceof Error ? error.message : 'Registration failed'));
      throw error; // Re-throw to be handled by the UI
    } finally {
      dispatch(setLoading(false));
    }
  };

  const login = async (email: string, password: string) => {
    try {
      dispatch(setLoading(true));
      const userCredential = await doSignInWithEmailAndPassword(email, password);
      
      // Update Redux state immediately to prevent race condition
      const token = await userCredential.user.getIdToken();
      
      const userData = {
        uid: userCredential.user.uid,
        displayName: userCredential.user.displayName || 'User',
        email: userCredential.user.email || '',
        phoneNumber: userCredential.user.phoneNumber || '',
        photoURL: userCredential.user.photoURL,
        token: token,
        lastLogin: new Date().toISOString(),
        isAuthenticated: true,
      };
      
      dispatch(setUser(userData));
      await AsyncStorage.setItem('userToken', token);
      
      console.log('✅ Email login successful and stored in Redux:', userData.email);
    } catch (error) {
      console.error(error);
      dispatch(setError(error instanceof Error ? error.message : 'Login failed'));
      throw error;
    } finally {
      dispatch(setLoading(false));
    }
  };

 

  const logout = async () => {
    try {
      dispatch(setLoading(true));
      
      // Clear Redux state immediately
      dispatch(logoutUser());
      dispatch(clearOrganizations());
      dispatch(clearTestSeries());
      
      // Sign out from Firebase
      await doSignOut();
      
      console.log('✅ User logged out successfully');
    } catch (error) {
      console.error('Logout error:', error);
      dispatch(setError(error instanceof Error ? error.message : 'Logout failed'));
      throw error;
    } finally {
      dispatch(setLoading(false));
    }
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout, signInWithGoogle, initializing }}>
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook to use the auth context
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};