import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  StatusBar,
  Dimensions,
  Modal,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@/constants/theme';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '@/store';
import { getUserOrganizations } from '@/services/organizationService';
import { setOrganizations, setLoading as setOrgLoading, setError as setOrgError } from '@/store/slices/organizationSlice';
import { getCurrentUserTestSeries } from '@/services/testSeriesService';
import { setTestSeries, setLoading as setTestSeriesLoading, setError as setTestSeriesError } from '@/store/slices/testSeriesSlice';
import { testApiConnection, debugAuthToken } from '@/services/testApi';
import { router } from 'expo-router';

// Get screen dimensions
const { width } = Dimensions.get('window');

// Type definitions
interface TestSeries {
  test_series_id: string;
  name: string;
  description: string;
}

interface Stats {
  totalTests: number;
  completedTests: number;
  averageScore: number;
  timeSpent: string;
}

// Demo data - replace with API calls later
const demoData = {
  organization: 'The Prep Lab',
  subtitle: 'Educational Platform',
  welcomeMessage: 'Welcome to the Tests section! Below you can find the test series available to you.',
  testSeries: [] as TestSeries[], // Empty array to show "No Test Series Available"
  stats: {
    totalTests: 0,
    completedTests: 0,
    averageScore: 0,
    timeSpent: '0h 0m'
  } as Stats
};

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const dispatch = useDispatch();
  const [refreshing, setRefreshing] = useState(false);
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [activeSection, setActiveSection] = useState('Tests');
  
  // Get real user data from Redux store
  const user = useSelector((state: RootState) => state.user);
  const organization = useSelector((state: RootState) => state.organization);
  const testSeriesState = useSelector((state: RootState) => state.testSeries);
  
  const currentUser = user.displayName || 'User';
  const userEmail = user.email || 'user@example.com';
  const userInitial = currentUser.charAt(0).toUpperCase();
  
  // Get organization name from API data or fallback to default
  const organizationName = organization.primaryOrganization?.name || 'The Prep Lab';
  const organizationId = organization.primaryOrganization?.org_id || 'default';

  const onRefresh = React.useCallback(async () => {
    setRefreshing(true);
    try {
      // Refresh organization data from API
      if (user.uid) {
        dispatch(setOrgLoading(true));
        const organizations = await getUserOrganizations();
        dispatch(setOrganizations(organizations));
        console.log('🔄 Organizations refreshed:', organizations.length);
        
        // Use the first organization to refresh test series
        if (organizations.length > 0) {
          await fetchTestSeriesData(user.uid, organizations[0].org_id);
        }
      }
    } catch (error) {
      console.error('❌ Failed to refresh data:', error);
      dispatch(setOrgError(error instanceof Error ? error.message : 'Failed to refresh data'));
    } finally {
      setRefreshing(false);
    }
  }, [user.uid]);

  // Test API and fetch data on component mount
  useEffect(() => {
    const initializeData = async () => {
      try {
        // Debug auth token
        const hasToken = await debugAuthToken();
        
        if (hasToken && user.uid) {
          // Test API connection
          const apiTest = await testApiConnection();
          console.log('🔍 API Test Result:', apiTest);
        }
      } catch (error) {
        console.error('❌ Failed to initialize data:', error);
      }
    };
    
    initializeData();
  }, []); // Empty dependency array - run only once on mount

  // Separate effect for fetching test series when we have the required data
  useEffect(() => {
    const fetchData = async () => {
      // Only fetch if we have a proper organization ID (not 'default')
      if (user.uid && organization.primaryOrganization?.org_id && !testSeriesState.loading && testSeriesState.testSeries.length === 0) {
        console.log('🔄 Fetching test series for user:', user.uid, 'org:', organization.primaryOrganization.org_id);
        await fetchTestSeriesData(user.uid, organization.primaryOrganization.org_id);
      }
    };

    fetchData();
  }, [user.uid, organization.primaryOrganization?.org_id]); // Only depend on user ID and actual organization ID

  const fetchTestSeriesData = React.useCallback(async (userId: string, orgId: string) => {
    // Prevent multiple simultaneous calls
    if (testSeriesState.loading) {
      console.log('⏳ Test series already loading, skipping...');
      return;
    }

    try {
      console.log('📚 Fetching test series for user:', userId, 'org:', orgId);
      dispatch(setTestSeriesLoading(true));
      
      const testSeriesData = await getCurrentUserTestSeries(userId, orgId);
      dispatch(setTestSeries(testSeriesData));
      
      console.log('✅ Test series fetched:', testSeriesData.length);
    } catch (error) {
      console.error('❌ Error fetching test series:', error);
      dispatch(setTestSeriesError(error instanceof Error ? error.message : 'Failed to fetch test series'));
    }
  }, [testSeriesState.loading]);

  const toggleSidebar = () => {
    setSidebarVisible(!sidebarVisible);
  };

  const handleMenuItemPress = (section: string, subsection?: string) => {
    setActiveSection(subsection || section);
    setSidebarVisible(false);
    
    // Handle navigation based on selection
    console.log(`Navigating to: ${section} -> ${subsection || 'main'}`);
    // TODO: Add actual navigation logic here
  };

  const handleViewTests = (testSeries: TestSeries) => {
    console.log('📚 View tests for series:', testSeries.name, 'ID:', testSeries.test_series_id);
    
    // Navigate to tests screen with test series data
    router.push({
      pathname: `/tests/[testSeriesId]`,
      params: {
        testSeriesId: testSeries.test_series_id,
        testSeriesName: testSeries.name,
      }
    });
  };

  const renderSidebar = () => {
    if (!sidebarVisible) return null;
    
    return (
      <Modal
        visible={sidebarVisible}
        transparent={true}
        animationType="none"
        onRequestClose={toggleSidebar}
      >
        <View style={styles.sidebarOverlay}>
          <TouchableOpacity 
            style={styles.sidebarBackdrop} 
            onPress={toggleSidebar}
            activeOpacity={1}
          />
          <View style={styles.sidebar}>
            <ScrollView style={styles.sidebarContent}>
              {/* Header */}
              <View style={styles.sidebarHeader}>
                <View style={styles.sidebarHeaderLeft}>
                  <View style={styles.sidebarOrgIcon}>
                    <Ionicons name="school" size={28} color={colors.primary} />
                  </View>
                  <View style={styles.sidebarOrgInfo}>
                    <Text style={styles.sidebarOrgSubtitle}>Educational Platform</Text>
                  </View>
                </View>
                <TouchableOpacity 
                  style={styles.sidebarCloseButton}
                  onPress={toggleSidebar}
                >
                  <Ionicons name="close" size={24} color={colors.neutral500} />
                </TouchableOpacity>
              </View>

              {/* Organization Section */}
              <View style={styles.sidebarSection}>
                <Text style={styles.sidebarSectionTitle}>ORGANIZATION</Text>
                <TouchableOpacity 
                  style={styles.sidebarItem}
                  onPress={() => handleMenuItemPress('Organization', organizationName)}
                >
                  <Ionicons name="business" size={20} color={colors.neutral500} />
                  <Text style={styles.sidebarItemText}>{organizationName}</Text>
                </TouchableOpacity>
              </View>

              {/* Learning Hub Section */}
              <View style={styles.sidebarSection}>
                <Text style={styles.sidebarSectionTitle}>LEARNING HUB</Text>
                <TouchableOpacity 
                  style={[
                    styles.sidebarItem,
                    activeSection === 'Tests' && styles.sidebarItemActive
                  ]}
                  onPress={() => handleMenuItemPress('Learning Hub', 'Tests')}
                >
                  <Ionicons name="library" size={20} color={activeSection === 'Tests' ? colors.primary : colors.neutral500} />
                  <Text style={[
                    styles.sidebarItemText,
                    activeSection === 'Tests' && styles.sidebarItemTextActive
                  ]}>Tests</Text>
                </TouchableOpacity>
              </View>

              {/* User Profile Section */}
              <View style={styles.sidebarUserSection}>
                <View style={styles.sidebarUserCard}>
                  <View style={styles.sidebarUserAvatar}>
                    <Text style={styles.sidebarUserInitial}>{userInitial}</Text>
                  </View>
                  <View style={styles.sidebarUserInfo}>
                    <Text style={styles.sidebarUserName} numberOfLines={1}>
                      {currentUser.length > 15 ? `${currentUser.substring(0, 15)}...` : currentUser}
                    </Text>
                    <Text style={styles.sidebarUserEmail} numberOfLines={1}>{userEmail}</Text>
                  </View>
                  <View style={styles.sidebarUserStatus}>
                    <View style={styles.sidebarUserOnline} />
                  </View>
                </View>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    );
  };

  const renderHeader = () => (
    <View style={styles.header}>
      <View style={styles.organizationInfo}>
        <View style={styles.orgIcon}>
          <Ionicons name="school" size={24} color={colors.primary} />
        </View>
        <View style={styles.orgDetails}>
          <Text style={styles.orgName}>PrepLab</Text>
          <Text style={styles.orgSubtitle}>Educational Platform</Text>
        </View>
      </View>
      
      <TouchableOpacity 
        style={styles.menuButton}
        onPress={toggleSidebar}
      >
        <Ionicons 
          name={sidebarVisible ? "close" : "menu"} 
          size={24} 
          color={colors.primary} 
        />
      </TouchableOpacity>
    </View>
  );

  const renderWelcomeSection = () => (
    <View style={styles.welcomeSection}>
      <View style={styles.welcomeHeader}>
        <Ionicons name="library" size={28} color={colors.primary} />
        <Text style={styles.welcomeTitle}>Tests</Text>
      </View>
      <Text style={styles.welcomeMessage}>{demoData.welcomeMessage}</Text>
    </View>
  );

  const renderTestSeriesSection = () => {
    // Debug: Log the current state
    console.log('🔍 Debug - Test Series State:', {
      loading: testSeriesState.loading,
      testSeriesCount: testSeriesState.testSeries.length,
      testSeries: testSeriesState.testSeries,
      error: testSeriesState.error
    });

    return (
      <View style={styles.testSeriesSection}>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleContainer}>
            <Ionicons name="layers" size={24} color={colors.primary} />
            <Text style={styles.sectionTitle}>Available Test Series ({testSeriesState.testSeries.length})</Text>
          </View>
        </View>

      {testSeriesState.loading ? (
        <View style={styles.emptyState}>
          <View style={styles.emptyIconContainer}>
            <Ionicons name="library" size={80} color={colors.neutral300} />
          </View>
          <Text style={styles.emptyTitle}>Loading Test Series...</Text>
          <Text style={styles.emptyMessage}>
            Please wait while we fetch your test series.
          </Text>
        </View>
      ) : testSeriesState.testSeries.length === 0 ? (
        <View style={styles.emptyState}>
          <View style={styles.emptyIconContainer}>
            <Ionicons name="document-outline" size={80} color={colors.neutral300} />
          </View>
          <Text style={styles.emptyTitle}>No Test Series Available</Text>
          <Text style={styles.emptyMessage}>
            You don't have access to any test series at the moment. Please contact your administrator.
          </Text>
          <TouchableOpacity style={styles.refreshButton} onPress={onRefresh}>
            <Ionicons name="refresh" size={20} color={colors.primary} />
            <Text style={styles.refreshText}>Refresh</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.testSeriesList}>
          {testSeriesState.testSeries.map((series, index) => (
            <View key={series.test_series_id} style={styles.testSeriesCard}>
              <View style={styles.seriesIcon}>
                <Ionicons name="document-text" size={24} color={colors.primary} />
              </View>
              <View style={styles.seriesInfo}>
                <Text style={styles.seriesTitle}>{series.name}</Text>
                <Text style={styles.seriesSubtitle}>
                  {series.description || 'Test series for comprehensive evaluation'}
                </Text>
              </View>
              <TouchableOpacity 
                style={styles.viewTestsButton}
                onPress={() => handleViewTests(series)}
              >
                <Text style={styles.viewTestsText}>View Tests</Text>
                <Ionicons name="chevron-forward" size={16} color={colors.white} />
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}
      
      {/* Show test series error */}
      {testSeriesState.error && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Test Series Error: {testSeriesState.error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={onRefresh}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
  };

  return (
    <View style={styles.mainContainer}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
      
      {/* Fixed Header */}
      <View style={styles.headerContainer}>
        {renderHeader()}
      </View>
      
      {/* Scrollable Content */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: 80 + insets.bottom } // Dynamic padding for tab bar + safe area
        ]}
        refreshControl={
          <RefreshControl 
            refreshing={refreshing || organization.loading || testSeriesState.loading} 
            onRefresh={onRefresh} 
          />
        }
        showsVerticalScrollIndicator={false}
        bounces={true}
      >
        {renderWelcomeSection()}
        {renderTestSeriesSection()}
        
        {/* Show organization loading state */}
        {organization.loading && (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Loading organization data...</Text>
          </View>
        )}
        
        {/* Show organization error */}
        {organization.error && (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>Error: {organization.error}</Text>
            <TouchableOpacity style={styles.retryButton} onPress={onRefresh}>
              <Text style={styles.retryText}>Retry</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* Sidebar */}
      {renderSidebar()}
    </View>
  );
}

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    width: '100%',
    backgroundColor: colors.neutral100,
    paddingTop: StatusBar.currentHeight || 0,
  },
  headerContainer: {
    width: '100%',
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral200,
    elevation: 2,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 15,
    width: '100%',
  },
  organizationInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  orgIcon: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: colors.neutral100,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  orgDetails: {
    flex: 1,
  },
  orgName: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.neutral900,
  },
  orgSubtitle: {
    fontSize: 14,
    color: colors.neutral500,
    marginTop: 2,
  },
  scrollView: {
    flex: 1,
    width: '100%',
    backgroundColor: colors.neutral100,
  },
  scrollContent: {
    flexGrow: 1,
    width: '100%',
    // paddingBottom will be set dynamically with safe area insets
  },
  welcomeSection: {
    backgroundColor: colors.white,
    marginHorizontal: 12,
    marginTop: 16,
    marginBottom: 16,
    padding: 20,
    borderRadius: 12,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  welcomeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  welcomeTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.neutral900,
    marginLeft: 12,
  },
  welcomeMessage: {
    fontSize: 16,
    color: colors.neutral500,
    lineHeight: 24,
  },
  testSeriesSection: {
    backgroundColor: colors.white,
    marginHorizontal: 12,
    marginBottom: 16,
    borderRadius: 12,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionHeader: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral200,
  },
  sectionTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.neutral900,
    marginLeft: 6,
  },
  emptyState: {
    padding: 40,
    alignItems: 'center',
  },
  emptyIconContainer: {
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.neutral900,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyMessage: {
    fontSize: 14,
    color: colors.neutral500,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  refreshButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.neutral100,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  refreshText: {
    color: colors.primary,
    fontWeight: '500',
    marginLeft: 8,
  },
  testSeriesList: {
    padding: 20,
  },
  testSeriesCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: colors.neutral100,
    borderRadius: 8,
    marginBottom: 12,
  },
  seriesIcon: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: colors.neutral100,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  seriesInfo: {
    flex: 1,
  },
  seriesTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.neutral900,
    marginBottom: 4,
  },
  seriesSubtitle: {
    fontSize: 14,
    color: colors.neutral500,
    marginBottom: 6,
  },
  seriesStats: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  seriesStat: {
    fontSize: 12,
    color: colors.neutral400,
    marginRight: 8,
  },
  // Menu button styles
  menuButton: {
    padding: 8,
  },
  // Sidebar styles
  sidebarOverlay: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  sidebarBackdrop: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  sidebar: {
    width: width * 0.75,
    maxWidth: 300,
    backgroundColor: colors.white,
    elevation: 8,
    shadowColor: colors.black,
    shadowOffset: { width: 2, height: 0 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
  },
  sidebarContent: {
    flex: 1,
  },
  sidebarHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: colors.neutral100,
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral200,
  },
  sidebarHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  sidebarCloseButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: colors.white,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  sidebarOrgIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: colors.neutral100,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  sidebarOrgInfo: {
    flex: 1,
  },
  sidebarOrgSubtitle: {
    fontSize: 14,
    color: colors.neutral500,
    marginTop: 2,
  },
  sidebarSection: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  sidebarSectionTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.neutral400,
    marginBottom: 12,
    letterSpacing: 0.5,
  },
  sidebarSectionSubtitle: {
    fontSize: 12,
    color: colors.neutral500,
    marginBottom: 16,
    lineHeight: 16,
  },
  sidebarItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginBottom: 4,
  },
  sidebarItemActive: {
    backgroundColor: colors.neutral100,
  },
  sidebarItemText: {
    fontSize: 16,
    color: colors.neutral500,
    marginLeft: 12,
    fontWeight: '500',
  },
  sidebarItemTextActive: {
    color: colors.primary,
    fontWeight: '600',
  },
  sidebarUserSection: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: colors.neutral200,
    marginTop: 'auto',
  },
  sidebarUserCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.neutral100,
    padding: 16,
    borderRadius: 12,
  },
  sidebarUserAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  sidebarUserInitial: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '600',
  },
  sidebarUserInfo: {
    flex: 1,
  },
  sidebarUserName: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.neutral900,
  },
  sidebarUserEmail: {
    fontSize: 12,
    color: colors.neutral500,
    marginTop: 2,
  },
  sidebarUserStatus: {
    alignItems: 'center',
  },
  sidebarUserOnline: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.green,
  },
  loadingContainer: {
    padding: 20,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: colors.neutral500,
  },
  errorContainer: {
    padding: 20,
    margin: 16,
    backgroundColor: colors.white,
    borderRadius: 12,
    alignItems: 'center',
  },
  errorText: {
    fontSize: 14,
    color: colors.rose,
    textAlign: 'center',
    marginBottom: 12,
  },
  retryButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  retryText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '500',
  },
  viewTestsButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  viewTestsText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '500',
    marginRight: 4,
  },
});