import { apiCall, API_ENDPOINTS } from './api';

export interface Test {
  test_id: string;
  name: string;
  duration: string;
  total_questions: number;
  total_marks: string;
  button_state: 'start' | 'view_results';
  created_at: number;
  created_by: {
    owner_uid: string;
    email: string;
    name: string;
  };
  calculator?: boolean;
  attempt_id?: string;
  score?: number | null;
  completed_at?: number;
}

export interface TestsInSeriesResponse {
  test_series_id: string;
  test_series_name: string;
  test_series_description: string;
  tests: Test[];
  total_tests: number;
}

export interface GetTestsInSeriesPayload {
  org_id: string;
  user_id: string;
  test_series_id: string;
}

/**
 * Get tests in a specific test series for a user
 * @param payload - Object containing org_id, user_id, and test_series_id
 * @returns Tests data with test series information
 */
export const getTestsInSeries = async (payload: GetTestsInSeriesPayload): Promise<TestsInSeriesResponse> => {
  try {
    console.log('🔍 Fetching tests in series:', payload);
    const response = await apiCall(API_ENDPOINTS.GET_TESTS_IN_SERIES, 'POST', payload);
    
    console.log('🔍 Raw Tests API Response:', JSON.stringify(response, null, 2));
    
    if (response && typeof response === 'object') {
      console.log(`✅ Found ${response.tests?.length || 0} tests in series: ${response.test_series_name}`);
      return response as TestsInSeriesResponse;
    } else {
      console.warn('⚠️ API response has unexpected structure:', response);
      throw new Error('Invalid response structure from tests API');
    }
  } catch (error) {
    console.error('❌ Failed to fetch tests in series:', error);
    throw error;
  }
};

/**
 * Get tests in series for the current user and organization
 */
export const getCurrentUserTestsInSeries = async (
  userId: string, 
  orgId: string, 
  testSeriesId: string
): Promise<TestsInSeriesResponse> => {
  try {
    if (!userId || !orgId || !testSeriesId) {
      throw new Error('User ID, Organization ID, and Test Series ID are required');
    }
    
    const payload: GetTestsInSeriesPayload = {
      org_id: orgId,
      user_id: userId,
      test_series_id: testSeriesId
    };
    
    return await getTestsInSeries(payload);
  } catch (error) {
    console.error('❌ Failed to get current user tests in series:', error);
    throw error;
  }
};