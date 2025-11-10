import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  Alert,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@/constants/theme';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '@/store';
import { useLocalSearchParams, router } from 'expo-router';
import { startTest, getAttempt } from '@/services/testAttemptService';
import { setLoading, setError, setTestSession } from '@/store/slices/testAttemptSlice';

export default function TestInstructionsScreen() {
  const dispatch = useDispatch();
  
  // Get params from navigation
  const { testId, testName, duration, totalQuestions, totalMarks, calculator, attemptId, attemptData } = useLocalSearchParams();
  
  // Get state from Redux
  const user = useSelector((state: RootState) => state.user);
  const organization = useSelector((state: RootState) => state.organization);
  const testAttempt = useSelector((state: RootState) => state.testAttempt);

  const organizationId = organization.primaryOrganization?.org_id || 'default';

  // Load attempt data when instructions page loads
  useEffect(() => {
    if (user.uid && organizationId && attemptId) {
      loadAttemptData();
    }
  }, [user.uid, organizationId, attemptId]);

  const loadAttemptData = async () => {
    try {
      dispatch(setLoading(true));
      console.log('📋 Loading attempt details on instructions page...');
      
      const attemptResponse = await getAttempt(user.uid, organizationId, attemptId as string);
      
      // Parse attempt data from params as fallback
      let parsedAttemptData;
      try {
        parsedAttemptData = JSON.parse(attemptData as string);
      } catch {
        parsedAttemptData = attemptResponse.attempt_data;
      }
      
      // Set up test session in Redux with loaded data
      dispatch(setTestSession({
        attemptData: parsedAttemptData,
        testDetails: attemptResponse.test_details,
        attemptId: attemptId as string,
      }));
      
      console.log('✅ Attempt data loaded successfully');
    } catch (error) {
      console.error('❌ Error loading attempt data:', error);
      dispatch(setError(error instanceof Error ? error.message : 'Failed to load test data'));
    }
  };

  const handleStartTest = async () => {
    if (!user.uid || !organizationId || !attemptId) {
      Alert.alert('Error', 'Missing required information to start the test.');
      return;
    }

    try {
      // Check if test data is loaded
      if (!testAttempt.currentAttempt) {
        Alert.alert('Error', 'Test data not loaded. Please wait and try again.');
        return;
      }

      // Data is already loaded, just navigate
      console.log('🚀 Navigating to test screen...');
      console.log('✅ Test setup complete, navigating to test screen');
      router.push({
        pathname: '/test-taking/[attemptId]' as any,
        params: {
          attemptId: attemptId as string,
        }
      });
      
    } catch (error) {
      console.error('❌ Error starting test:', error);
      dispatch(setError(error instanceof Error ? error.message : 'Failed to start test'));
      Alert.alert(
        'Error Starting Test',
        error instanceof Error ? error.message : 'Failed to start test. Please try again.',
        [{ text: 'OK' }]
      );
    }
  };

  const testInstructions = [
    'Read each question carefully before answering',
    'You can navigate between questions using Next/Previous buttons',
    'Your answers are automatically saved',
    'Submit the test before time runs out',
    'Once started, the timer cannot be paused',
  ];

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.white} />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={24} color={colors.neutral900} />
        </TouchableOpacity>
        
        <Text style={styles.headerTitle}>Back to Tests</Text>
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {/* Test Info Card */}
        <View style={styles.testInfoCard}>
          <View style={styles.testIconContainer}>
            <Ionicons name="document-text" size={32} color={colors.primary} />
          </View>
          
          <Text style={styles.testTitle} numberOfLines={2}>
            {testName || 'Test'}
          </Text>
          
          <View style={styles.testMetaContainer}>
            <View style={styles.metaRow}>
              <View style={styles.metaItem}>
                <Ionicons name="time" size={20} color={colors.neutral600} />
                <Text style={styles.metaLabel}>Duration:</Text>
                <Text style={styles.metaValue}>{duration} minutes</Text>
              </View>
            </View>
            
            <View style={styles.metaRow}>
              <View style={styles.metaItem}>
                <Ionicons name="star" size={20} color={colors.neutral600} />
                <Text style={styles.metaLabel}>Total Marks:</Text>
                <Text style={styles.metaValue}>{totalMarks}</Text>
              </View>
            </View>
            
            <View style={styles.metaRow}>
              <View style={styles.metaItem}>
                <Ionicons name="help-circle" size={20} color={colors.neutral600} />
                <Text style={styles.metaLabel}>Questions:</Text>
                <Text style={styles.metaValue}>{totalQuestions}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Instructions Card */}
        <View style={styles.instructionsCard}>
          <Text style={styles.instructionsTitle}>Test Instructions</Text>
          
          {testInstructions.map((instruction, index) => (
            <View key={index} style={styles.instructionItem}>
              <Text style={styles.bullet}>•</Text>
              <Text style={styles.instructionText}>{instruction}</Text>
            </View>
          ))}
          
          {calculator === 'true' && (
            <View style={styles.calculatorInfo}>
              <Ionicons name="calculator" size={16} color={colors.primary} />
              <Text style={styles.calculatorText}>Calculator is allowed for this test</Text>
            </View>
          )}
        </View>

        {/* Start Button */}
        <TouchableOpacity 
          style={[styles.startButton, testAttempt.loading && styles.startButtonDisabled]}
          onPress={handleStartTest}
          disabled={testAttempt.loading}
        >
          {testAttempt.loading ? (
            <>
              <Text style={styles.startButtonText}>Starting Test...</Text>
            </>
          ) : (
            <>
              <Ionicons name="play" size={20} color={colors.white} />
              <Text style={styles.startButtonText}>Start Test</Text>
            </>
          )}
        </TouchableOpacity>

        {testAttempt.error && (
          <View style={styles.errorContainer}>
            <Ionicons name="alert-circle" size={20} color={colors.rose} />
            <Text style={styles.errorText}>{testAttempt.error}</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.neutral50,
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
    marginRight: 16,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.neutral900,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  testInfoCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 24,
    marginBottom: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.neutral200,
  },
  testIconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  testTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.neutral900,
    textAlign: 'center',
    marginBottom: 20,
  },
  testMetaContainer: {
    width: '100%',
    gap: 12,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  metaLabel: {
    fontSize: 14,
    color: colors.neutral600,
  },
  metaValue: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.neutral900,
  },
  instructionsCard: {
    backgroundColor: colors.neutral100,
    borderRadius: 12,
    padding: 20,
    marginBottom: 30,
  },
  instructionsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.neutral800,
    marginBottom: 16,
  },
  instructionItem: {
    flexDirection: 'row',
    marginBottom: 12,
    paddingRight: 8,
  },
  bullet: {
    fontSize: 16,
    color: colors.neutral700,
    marginRight: 12,
    marginTop: 2,
  },
  instructionText: {
    flex: 1,
    fontSize: 14,
    color: colors.neutral700,
    lineHeight: 20,
  },
  calculatorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: colors.neutral200,
  },
  calculatorText: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: '500',
  },
  startButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: colors.green,
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    marginBottom: 20,
  },
  startButtonDisabled: {
    backgroundColor: colors.neutral400,
  },
  startButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.white,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.rose + '15',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.rose,
  },
  errorText: {
    flex: 1,
    fontSize: 14,
    color: colors.rose,
  },
});