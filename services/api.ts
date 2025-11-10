import AsyncStorage from '@react-native-async-storage/async-storage';

// Base URL for all API calls
export const BASE_URL = 'https://psquared-backend-582546076.asia-south2.run.app/vedasis';

// API endpoints
export const API_ENDPOINTS = {
  GET_USER_INFO: '/users/action/get_info',
  GET_TEST_SERIES: '/tests/main/get_test_series',
  GET_TESTS_IN_SERIES: '/tests/main/get_tests_in_series',
  
  // Test Attempt endpoints
  START_TEST: '/tests/main/start_test',
  GET_ATTEMPT: '/tests/main/get_attempt',
  START_ATTEMPT: '/tests/main/start_attempt',
  GET_ATTEMPT_QUESTION: '/tests/main/get_attempt_question',
  SUBMIT_ANSWER: '/tests/main/submit_answer',
  SUBMIT_ATTEMPT: '/tests/main/submit_attempt',
};

/**
 * Get the authorization token from AsyncStorage
 */
export const getAuthToken = async (): Promise<string | null> => {
  try {
    const token = await AsyncStorage.getItem('userToken');
    return token;
  } catch (error) {
    console.error('Error getting auth token:', error);
    return null;
  }
};

/**
 * Create headers with authorization token
 */
export const createAuthHeaders = async () => {
  const token = await getAuthToken();
  
  if (!token) {
    throw new Error('No authentication token found');
  }

  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`,
  };
};

/**
 * Generic API call function
 */
export const apiCall = async (
  endpoint: string,
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' = 'GET',
  body?: any
) => {
  try {
    const headers = await createAuthHeaders();
    const url = `${BASE_URL}${endpoint}`;
    
    console.log(`🌐 API Call: ${method} ${url}`);
    
    const config: RequestInit = {
      method,
      headers,
    };
    
    if (body && method !== 'GET') {
      config.body = JSON.stringify(body);
    }
    
    const response = await fetch(url, config);
    
    if (!response.ok) {
      throw new Error(`API call failed: ${response.status} ${response.statusText}`);
    }
    
    const data = await response.json();
    console.log(`✅ API Response:`, data);
    
    return data;
  } catch (error) {
    console.error(`❌ API Error:`, error);
    throw error;
  }
};