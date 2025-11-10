import { apiCall, API_ENDPOINTS } from './api';

export interface Organization {
  org_id: string;
  name: string;
  access: string | null;
}

/**
 * Get user organization information
 * @returns Array of organizations the user has access to
 */
export const getUserOrganizations = async (): Promise<Organization[]> => {
  try {
    console.log('📋 Fetching user organizations...');
    const response = await apiCall(API_ENDPOINTS.GET_USER_INFO);
    
    // The API returns an array of organizations directly
    if (Array.isArray(response)) {
      console.log(`✅ Found ${response.length} organizations for user`);
      return response;
    } else {
      console.warn('⚠️ API response is not an array:', response);
      return [];
    }
  } catch (error) {
    console.error('❌ Failed to fetch user organizations:', error);
    throw error;
  }
};

/**
 * Get the primary organization name for display
 * @returns The name of the first organization or a default value
 */
export const getPrimaryOrganizationName = async (): Promise<string> => {
  try {
    const organizations = await getUserOrganizations();
    
    if (organizations.length > 0) {
      return organizations[0].name;
    } else {
      return 'The Prep Lab'; // Default fallback
    }
  } catch (error) {
    console.error('❌ Failed to get primary organization name:', error);
    return 'The Prep Lab'; // Default fallback on error
  }
};