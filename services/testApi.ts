import { getUserOrganizations } from './organizationService';

/**
 * Test the API connection and organization fetching
 * This is a utility function for debugging
 */
export const testApiConnection = async () => {
  try {
    console.log('🔧 Testing API connection...');
    
    const organizations = await getUserOrganizations();
    
    console.log('✅ API Test Success:');
    console.log('📊 Organizations found:', organizations.length);
    
    organizations.forEach((org, index) => {
      console.log(`   ${index + 1}. ${org.name} (${org.org_id})`);
    });
    
    return {
      success: true,
      data: organizations,
      message: `Found ${organizations.length} organizations`
    };
    
  } catch (error) {
    console.error('❌ API Test Failed:', error);
    
    return {
      success: false,
      data: null,
      message: error instanceof Error ? error.message : 'Unknown error'
    };
  }
};

/**
 * Debug function to check authentication token
 */
export const debugAuthToken = async () => {
  try {
    const AsyncStorage = await import('@react-native-async-storage/async-storage');
    const token = await AsyncStorage.default.getItem('userToken');
    
    if (token) {
      console.log('🔑 Token found (first 20 chars):', token.substring(0, 20) + '...');
      return true;
    } else {
      console.log('❌ No token found in AsyncStorage');
      return false;
    }
  } catch (error) {
    console.error('❌ Error checking token:', error);
    return false;
  }
};