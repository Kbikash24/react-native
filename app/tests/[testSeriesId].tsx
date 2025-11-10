import React, { useEffect, useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  StatusBar,
  Alert,
  TextInput,
  Modal,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@/constants/theme';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '@/store';
import { useLocalSearchParams, router } from 'expo-router';
import { getCurrentUserTestsInSeries, Test } from '@/services/testsService';
import { setLoading, setTests, setError, clearTests } from '@/store/slices/testsSlice';
import { startTest } from '@/services/testAttemptService';

// Filter and sort types
type FilterType = 'all' | 'available' | 'completed';
type SortType = 'name' | 'duration' | 'questions' | 'marks';
type SortOrder = 'asc' | 'desc';

export default function TestsScreen() {
  const dispatch = useDispatch();
  const [refreshing, setRefreshing] = useState(false);
  const insets = useSafeAreaInsets();
  
  // Search and filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterType>('all');
  const [sortBy, setSortBy] = useState<SortType>('name');
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');
  const [showFilters, setShowFilters] = useState(false);
  const [startingTestId, setStartingTestId] = useState<string | null>(null);
  
  // Get params from navigation
  const { testSeriesId, testSeriesName } = useLocalSearchParams();
  
  // Get state from Redux
  const user = useSelector((state: RootState) => state.user);
  const organization = useSelector((state: RootState) => state.organization);
  const testsState = useSelector((state: RootState) => state.tests);

  const organizationId = organization.primaryOrganization?.org_id || 'default';

  // Filter and sort tests based on search and filters
  const filteredAndSortedTests = useMemo(() => {
    // Create a copy of the tests array to avoid mutating the original
    let filtered = [...testsState.tests];

    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      filtered = filtered.filter(test => 
        test.name.toLowerCase().includes(query)
      );
    }

    // Apply status filter
    if (activeFilter !== 'all') {
      filtered = filtered.filter(test => {
        if (activeFilter === 'available') return test.button_state === 'start';
        if (activeFilter === 'completed') return test.button_state === 'view_results';
        return true;
      });
    }

    // Apply sorting
    filtered.sort((a, b) => {
      let aValue: any, bValue: any;
      
      switch (sortBy) {
        case 'name':
          aValue = a.name.toLowerCase();
          bValue = b.name.toLowerCase();
          return sortOrder === 'asc' 
            ? aValue.localeCompare(bValue)
            : bValue.localeCompare(aValue);
            
        case 'duration':
          // Convert duration strings to numbers for comparison (assuming format like "60" or "120")
          aValue = parseInt(a.duration) || 0;
          bValue = parseInt(b.duration) || 0;
          return sortOrder === 'asc' 
            ? aValue - bValue
            : bValue - aValue;
            
        case 'questions':
          aValue = a.total_questions;
          bValue = b.total_questions;
          return sortOrder === 'asc' 
            ? aValue - bValue
            : bValue - aValue;
            
        case 'marks':
          // Convert marks strings to numbers for comparison (assuming format like "100" or "150")
          aValue = parseInt(a.total_marks) || 0;
          bValue = parseInt(b.total_marks) || 0;
          return sortOrder === 'asc' 
            ? aValue - bValue
            : bValue - aValue;
            
        default:
          return 0;
      }
    });

    return filtered;
  }, [testsState.tests, searchQuery, activeFilter, sortBy, sortOrder]);

  // Get filter counts
  const filterCounts = useMemo(() => {
    const available = testsState.tests.filter(t => t.button_state === 'start').length;
    const completed = testsState.tests.filter(t => t.button_state === 'view_results').length;
    return { all: testsState.tests.length, available, completed };
  }, [testsState.tests]);

  // Fetch tests when component mounts or params change
  useEffect(() => {
    // Only fetch if we have a proper organization ID (not 'default')
    if (user.uid && organization.primaryOrganization?.org_id && testSeriesId) {
      fetchTests();
    }

    // Clear tests when component unmounts
    return () => {
      dispatch(clearTests());
    };
  }, [user.uid, organization.primaryOrganization?.org_id, testSeriesId]);

  const fetchTests = async () => {
    // Don't fetch if we don't have a proper organization ID
    if (!organization.primaryOrganization?.org_id) {
      console.warn('⚠️ No organization ID available, skipping test fetch');
      return;
    }

    try {
      dispatch(setLoading(true));
      const testsData = await getCurrentUserTestsInSeries(
        user.uid, 
        organization.primaryOrganization.org_id, 
        testSeriesId as string
      );
      dispatch(setTests(testsData));
    } catch (error) {
      console.error('❌ Error fetching tests:', error);
      dispatch(setError(error instanceof Error ? error.message : 'Failed to fetch tests'));
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await fetchTests();
    } finally {
      setRefreshing(false);
    }
  };

  const handleStartTest = async (test: Test) => {
    if (!user.uid || !organizationId) {
      Alert.alert('Error', 'Missing required information to start the test.');
      return;
    }

    try {
      // Show loading state on the button
      setStartingTestId(test.test_id);
      console.log('🚀 Starting test:', test.test_id);
      
      // Call start_test API first
      const startResponse = await startTest(user.uid, organizationId, test.test_id);
      console.log('✅ Test started, attempt ID:', startResponse.attempt_id);

      // Navigate to test instructions screen with attempt data
      router.push({
        pathname: `/test-instructions/[testId]`,
        params: {
          testId: test.test_id,
          testName: test.name,
          duration: test.duration,
          totalQuestions: test.total_questions.toString(),
          totalMarks: test.total_marks,
          calculator: test.calculator ? 'true' : 'false',
          attemptId: startResponse.attempt_id,
          // Pass attempt data as well
          attemptData: JSON.stringify(startResponse.attempt_data),
        }
      });

    } catch (error) {
      console.error('❌ Error starting test:', error);
      Alert.alert(
        'Error Starting Test',
        error instanceof Error ? error.message : 'Failed to start test. Please try again.',
        [{ text: 'OK' }]
      );
    } finally {
      setStartingTestId(null);
    }
  };

  const handleViewResults = (test: Test) => {
    Alert.alert(
      'Test Results',
      `View results for "${test.name}"\n\nScore: ${test.score || 'N/A'}\nCompleted: ${test.completed_at ? new Date(test.completed_at * 1000).toLocaleDateString() : 'N/A'}`,
      [
        {
          text: 'Close',
          style: 'cancel',
        },
        {
          text: 'View Details',
          onPress: () => {
            // TODO: Navigate to detailed results screen
            console.log('📊 Viewing results:', test.test_id);
            Alert.alert('Coming Soon', 'Detailed results feature will be implemented soon!');
          },
        },
      ]
    );
  };

  const renderTestCard = (test: Test, index: number) => (
    <View key={test.test_id} style={styles.testCard}>
      <View style={styles.testHeader}>
        <View style={styles.testIconContainer}>
          <Ionicons 
            name="document-text" 
            size={24} 
            color={test.button_state === 'view_results' ? colors.green : colors.primary} 
          />
        </View>
        <View style={styles.testInfo}>
          <Text style={styles.testName} numberOfLines={2}>
            {test.name}
          </Text>
          <View style={styles.testMeta}>
            <View style={styles.metaItem}>
              <Ionicons name="time" size={14} color={colors.neutral500} />
              <Text style={styles.metaText}>{test.duration} min</Text>
            </View>
            <View style={styles.metaItem}>
              <Ionicons name="help-circle" size={14} color={colors.neutral500} />
              <Text style={styles.metaText}>{test.total_questions} questions</Text>
            </View>
            <View style={styles.metaItem}>
              <Ionicons name="star" size={14} color={colors.neutral500} />
              <Text style={styles.metaText}>{test.total_marks} marks</Text>
            </View>
          </View>
          {test.calculator && (
            <View style={styles.calculatorBadge}>
              <Ionicons name="calculator" size={12} color={colors.primary} />
              <Text style={styles.calculatorText}>Calculator Allowed</Text>
            </View>
          )}
        </View>
      </View>

      <View style={styles.testActions}>
        {test.button_state === 'start' ? (
          <TouchableOpacity 
            style={[styles.startButton, startingTestId === test.test_id && styles.startButtonLoading]}
            onPress={() => handleStartTest(test)}
            disabled={startingTestId === test.test_id}
          >
            {startingTestId === test.test_id ? (
              <>
                <Text style={styles.startButtonText}>Starting...</Text>
              </>
            ) : (
              <>
                <Text style={styles.startButtonText}>Start Test</Text>
                <Ionicons name="play" size={16} color={colors.white} />
              </>
            )}
          </TouchableOpacity>
        ) : (
          <TouchableOpacity 
            style={styles.resultsButton}
            onPress={() => handleViewResults(test)}
          >
            <Text style={styles.resultsButtonText}>View Results</Text>
            <Ionicons name="bar-chart" size={16} color={colors.white} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  const renderHeader = () => (
    <View style={styles.header}>
      <TouchableOpacity 
        style={styles.backButton}
        onPress={() => router.back()}
      >
        <Ionicons name="arrow-back" size={24} color={colors.primary} />
      </TouchableOpacity>
      
      <View style={styles.headerContent}>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {testsState.currentTestSeries?.test_series_name || testSeriesName || 'Tests'}
        </Text>
        <Text style={styles.headerSubtitle}>
          {filteredAndSortedTests.length} of {testsState.total_tests} test{testsState.total_tests !== 1 ? 's' : ''}
        </Text>
      </View>

      <TouchableOpacity style={styles.refreshButton} onPress={onRefresh}>
        <Ionicons name="refresh" size={24} color={colors.primary} />
      </TouchableOpacity>
    </View>
  );

  const renderSearchAndFilters = () => (
    <View style={styles.searchAndFiltersContainer}>
      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color={colors.neutral500} style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search tests..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholderTextColor={colors.neutral500}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity 
            style={styles.clearSearchButton}
            onPress={() => setSearchQuery('')}
          >
            <Ionicons name="close-circle" size={20} color={colors.neutral500} />
          </TouchableOpacity>
        )}
      </View>

      {/* Filter Tabs */}
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterTabs}
      >
        <TouchableOpacity
          style={[styles.filterTab, activeFilter === 'all' && styles.activeFilterTab]}
          onPress={() => setActiveFilter('all')}
        >
          <Text style={[styles.filterTabText, activeFilter === 'all' && styles.activeFilterTabText]}>
            All ({filterCounts.all})
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.filterTab, activeFilter === 'available' && styles.activeFilterTab]}
          onPress={() => setActiveFilter('available')}
        >
          <Text style={[styles.filterTabText, activeFilter === 'available' && styles.activeFilterTabText]}>
            Available ({filterCounts.available})
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.filterTab, activeFilter === 'completed' && styles.activeFilterTab]}
          onPress={() => setActiveFilter('completed')}
        >
          <Text style={[styles.filterTabText, activeFilter === 'completed' && styles.activeFilterTabText]}>
            Completed ({filterCounts.completed})
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Sort and Filter Options */}
      <View style={styles.sortAndFilterRow}>
        <TouchableOpacity 
          style={styles.sortButton}
          onPress={() => setShowFilters(true)}
        >
          <Ionicons name="funnel" size={16} color={colors.primary} />
          <Text style={styles.sortButtonText}>Sort & Filter</Text>
        </TouchableOpacity>

        <View style={styles.resultsCount}>
          <Text style={styles.resultsCountText}>
            {filteredAndSortedTests.length} result{filteredAndSortedTests.length !== 1 ? 's' : ''}
          </Text>
        </View>
      </View>
    </View>
  );

  const renderSortModal = () => (
    <Modal
      visible={showFilters}
      animationType="slide"
      transparent={true}
      onRequestClose={() => setShowFilters(false)}
      statusBarTranslucent={false}
    >
      <TouchableOpacity 
        style={[styles.modalOverlay, { paddingTop: insets.top }]}
        activeOpacity={1}
        onPress={() => setShowFilters(false)}
      >
        <TouchableOpacity 
          style={styles.modalContent}
          activeOpacity={1}
          onPress={(e) => e.stopPropagation()}
        >
          {/* Modal Handle */}
          <View style={styles.modalHandle} />
          
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Sort & Filter</Text>
            <TouchableOpacity
              style={styles.modalCloseButton}
              onPress={() => setShowFilters(false)}
            >
              <Ionicons name="close" size={24} color={colors.neutral600} />
            </TouchableOpacity>
          </View>

          <View style={styles.modalSection}>
            <Text style={styles.sectionTitle}>Sort By</Text>
            <View style={styles.sortOptions}>
              {[
                { key: 'name', label: 'Name' },
                { key: 'duration', label: 'Duration' },
                { key: 'questions', label: 'Questions' },
                { key: 'marks', label: 'Marks' },
              ].map((option) => (
                <TouchableOpacity
                  key={option.key}
                  style={[styles.sortOption, sortBy === option.key && styles.activeSortOption]}
                  onPress={() => setSortBy(option.key as SortType)}
                >
                  <Text style={[styles.sortOptionText, sortBy === option.key && styles.activeSortOptionText]}>
                    {option.label}
                  </Text>
                  {sortBy === option.key && (
                    <TouchableOpacity
                      onPress={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                    >
                      <Ionicons 
                        name={sortOrder === 'asc' ? 'arrow-up' : 'arrow-down'} 
                        size={16} 
                        color={colors.primary} 
                      />
                    </TouchableOpacity>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <TouchableOpacity
            style={styles.applyButton}
            onPress={() => setShowFilters(false)}
          >
            <Text style={styles.applyButtonText}>Apply</Text>
          </TouchableOpacity>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.white} />
      
      {renderHeader()}
      {renderSearchAndFilters()}

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing || testsState.loading} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {testsState.loading && testsState.tests.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIconContainer}>
              <Ionicons name="documents" size={80} color={colors.neutral300} />
            </View>
            <Text style={styles.emptyTitle}>Loading Tests...</Text>
            <Text style={styles.emptyMessage}>
              Please wait while we fetch the tests in this series.
            </Text>
          </View>
        ) : testsState.error ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIconContainer}>
              <Ionicons name="alert-circle" size={80} color={colors.rose} />
            </View>
            <Text style={styles.emptyTitle}>Error Loading Tests</Text>
            <Text style={styles.emptyMessage}>
              {testsState.error}
            </Text>
            <TouchableOpacity style={styles.retryButton} onPress={fetchTests}>
              <Text style={styles.retryText}>Try Again</Text>
            </TouchableOpacity>
          </View>
        ) : testsState.tests.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIconContainer}>
              <Ionicons name="document-outline" size={80} color={colors.neutral300} />
            </View>
            <Text style={styles.emptyTitle}>No Tests Available</Text>
            <Text style={styles.emptyMessage}>
              This test series doesn't have any tests yet. Check back later or contact your administrator.
            </Text>
          </View>
        ) : (
          <View style={styles.testsContainer}>
            {testsState.currentTestSeries?.test_series_description && (
              <View style={styles.descriptionCard}>
                <Text style={styles.descriptionText}>
                  {testsState.currentTestSeries.test_series_description}
                </Text>
              </View>
            )}
            
            <View style={styles.testsHeader}>
              <Text style={styles.testsTitle}>Available Tests</Text>
              <View style={styles.statsContainer}>
                <View style={styles.statItem}>
                  <Text style={styles.statNumber}>{testsState.tests.filter(t => t.button_state === 'start').length}</Text>
                  <Text style={styles.statLabel}>Available</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statNumber}>{testsState.tests.filter(t => t.button_state === 'view_results').length}</Text>
                  <Text style={styles.statLabel}>Completed</Text>
                </View>
              </View>
            </View>

            {filteredAndSortedTests.map((test, index) => renderTestCard(test, index))}
          </View>
        )}
      </ScrollView>
      
      {renderSortModal()}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.white,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral200,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 20,
    backgroundColor: colors.neutral100,
  },
  headerContent: {
    flex: 1,
    marginLeft: 16,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.neutral900,
  },
  headerSubtitle: {
    fontSize: 14,
    color: colors.neutral600,
    marginTop: 2,
  },
  refreshButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 20,
    backgroundColor: colors.neutral100,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  testsContainer: {
    padding: 20,
  },
  descriptionCard: {
    backgroundColor: colors.neutral100,
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
  },
  descriptionText: {
    fontSize: 14,
    color: colors.neutral700,
    lineHeight: 20,
  },
  testsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  testsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.neutral900,
  },
  statsContainer: {
    flexDirection: 'row',
    gap: 16,
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.primary,
  },
  statLabel: {
    fontSize: 12,
    color: colors.neutral600,
    marginTop: 2,
  },
  testCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.neutral200,
    shadowColor: colors.neutral900,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  testHeader: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  testIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.neutral100,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  testInfo: {
    flex: 1,
  },
  testName: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.neutral900,
    marginBottom: 8,
  },
  testMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 12,
    color: colors.neutral600,
  },
  calculatorBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: colors.primary + '15',
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  calculatorText: {
    fontSize: 10,
    color: colors.primary,
    fontWeight: '500',
  },
  testActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  startButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  startButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '600',
  },
  startButtonLoading: {
    backgroundColor: colors.neutral400,
  },
  resultsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.green,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  resultsButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '600',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
    paddingTop: 100,
  },
  emptyIconContainer: {
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.neutral900,
    marginBottom: 12,
    textAlign: 'center',
  },
  emptyMessage: {
    fontSize: 14,
    color: colors.neutral600,
    textAlign: 'center',
    lineHeight: 20,
  },
  retryButton: {
    marginTop: 24,
    backgroundColor: colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  retryText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '600',
  },
  // Search and Filter Styles
  searchAndFiltersContainer: {
    backgroundColor: colors.white,
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral200,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.neutral100,
    borderRadius: 12,
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: colors.neutral900,
    paddingVertical: 12,
  },
  clearSearchButton: {
    padding: 4,
  },
  filterTabs: {
    paddingBottom: 16,
  },
  filterTab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 12,
    borderRadius: 20,
    backgroundColor: colors.neutral100,
  },
  activeFilterTab: {
    backgroundColor: colors.primary,
  },
  filterTabText: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.neutral600,
  },
  activeFilterTabText: {
    color: colors.white,
  },
  sortAndFilterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sortButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: colors.neutral100,
  },
  sortButtonText: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: '500',
  },
  resultsCount: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: colors.neutral100,
    borderRadius: 12,
  },
  resultsCountText: {
    fontSize: 12,
    color: colors.neutral600,
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
    paddingBottom: 40,
    maxHeight: '60%',
    minHeight: 300,
    shadowColor: colors.neutral900,
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  modalHandle: {
    width: 40,
    height: 4,
    backgroundColor: colors.neutral300,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.neutral900,
  },
  modalCloseButton: {
    padding: 4,
  },
  modalSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.neutral900,
    marginBottom: 12,
  },
  sortOptions: {
    gap: 8,
  },
  sortOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    backgroundColor: colors.neutral100,
  },
  activeSortOption: {
    backgroundColor: colors.primary + '15',
    borderWidth: 1,
    borderColor: colors.primary,
  },
  sortOptionText: {
    fontSize: 14,
    color: colors.neutral700,
  },
  activeSortOptionText: {
    color: colors.primary,
    fontWeight: '500',
  },
  applyButton: {
    backgroundColor: colors.primary,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    paddingBottom: 10,
  },
  applyButtonText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '600',
  },
});