import { apiCall, API_ENDPOINTS } from './api';

export interface TestSeries {
  test_series_id: string;
  name: string;
  description: string;
}

export interface GetTestSeriesPayload {
  org_id: string;
  user_id: string;
}

/**
 * Get test series for a specific organization and user
 * @param payload - Object containing org_id and user_id
 * @returns Array of test series
 */
export const getTestSeries = async (payload: GetTestSeriesPayload): Promise<TestSeries[]> => {
  try {
    console.log('📚 Fetching test series for:', payload);
    const response = await apiCall(API_ENDPOINTS.GET_TEST_SERIES, 'POST', payload);
    
    console.log('🔍 Raw API Response:', JSON.stringify(response, null, 2));
    
    // Handle the correct API response structure: { test_series: [...] }
    if (response && response.test_series && Array.isArray(response.test_series)) {
      console.log(`✅ Found ${response.test_series.length} test series`);
      return response.test_series;
    } else if (Array.isArray(response)) {
      // Fallback: in case API returns array directly
      console.log(`✅ Found ${response.length} test series (direct array)`);
      return response;
    } else {
      console.warn('⚠️ API response has unexpected structure:', response);
      return [];
    }
  } catch (error) {
    console.error('❌ Failed to fetch test series:', error);
    throw error;
  }
};

/**
 * Get test series for the current user and organization
 * Helper function that uses the current user and organization data
 */
export const getCurrentUserTestSeries = async (userId: string, orgId: string): Promise<TestSeries[]> => {
  try {
    if (!userId || !orgId) {
      throw new Error('User ID and Organization ID are required');
    }
    
    const payload: GetTestSeriesPayload = {
      org_id: orgId,
      user_id: userId
    };
    
    return await getTestSeries(payload);
  } catch (error) {
    console.error('❌ Failed to get current user test series:', error);
    throw error;
  }
};