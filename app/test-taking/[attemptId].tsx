import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  Alert,
  ScrollView,
  AppState,
  BackHandler,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@/constants/theme';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '@/store';
import { useLocalSearchParams, router } from 'expo-router';
import { 
  startAttempt, 
  getAttemptQuestion, 
  submitAnswer, 
  submitAttempt 
} from '@/services/testAttemptService';
import { 
  setLoading, 
  setError, 
  startTest, 
  endTest, 
  setCurrentQuestion, 
  navigateToQuestion, 
  setAnswer, 
  decrementTime, 
  clearTestSession 
} from '@/store/slices/testAttemptSlice';

export default function TestTakingScreen() {
  const dispatch = useDispatch();
  const insets = useSafeAreaInsets();
  const timerRef = useRef<number | null>(null);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showQuestionNavigation, setShowQuestionNavigation] = useState(false);
  
  // Get params from navigation
  const { attemptId } = useLocalSearchParams();
  
  // Get state from Redux
  const user = useSelector((state: RootState) => state.user);
  const organization = useSelector((state: RootState) => state.organization);
  const testAttempt = useSelector((state: RootState) => state.testAttempt);

  const organizationId = organization.primaryOrganization?.org_id || 'default';

  // Initialize test session
  useEffect(() => {
    if (attemptId && !testAttempt.isTestActive) {
      initializeTest();
    }

    // Prevent back navigation during test
    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
      if (testAttempt.isTestActive) {
        Alert.alert(
          'Exit Test?',
          'Are you sure you want to exit the test? Your progress will be saved.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Exit', onPress: handleExitTest },
          ]
        );
        return true; // Prevent default back action
      }
      return false;
    });

    return () => {
      backHandler.remove();
    };
  }, [attemptId]);

  // Timer effect
  useEffect(() => {
    if (testAttempt.isTimerActive && testAttempt.timeRemaining && testAttempt.timeRemaining > 0) {
      timerRef.current = setInterval(() => {
        dispatch(decrementTime());
      }, 1000);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    // Auto-submit when time runs out
    if (testAttempt.timeRemaining === 0 && testAttempt.isTestActive) {
      handleSubmitTest();
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [testAttempt.isTimerActive, testAttempt.timeRemaining]);

  // Load current question when question index changes
  useEffect(() => {
    if (testAttempt.isTestActive && attemptId) {
      loadQuestion(testAttempt.currentQuestionIndex);
    }
  }, [testAttempt.currentQuestionIndex]);

  // Set selected answer when current question changes
  useEffect(() => {
    if (testAttempt.currentQuestion) {
      setSelectedAnswer(testAttempt.currentQuestion.current_response);
    }
  }, [testAttempt.currentQuestion]);

  const initializeTest = async () => {
    try {
      dispatch(setLoading(true));
      
      // Start the attempt
      console.log('▶️ Starting attempt...');
      const startResponse = await startAttempt(user.uid, organizationId, attemptId as string);
      
      // Mark test as started in Redux
      dispatch(startTest(startResponse.start_time));
      
      // Load first question
      await loadQuestion(0);
      
      console.log('✅ Test initialized successfully');
    } catch (error) {
      console.error('❌ Error initializing test:', error);
      dispatch(setError(error instanceof Error ? error.message : 'Failed to initialize test'));
    }
  };

  const loadQuestion = async (questionIndex: number) => {
    try {
      console.log(`❓ Loading question ${questionIndex}...`);
      const questionResponse = await getAttemptQuestion(
        user.uid,
        organizationId,
        attemptId as string,
        questionIndex
      );
      
      dispatch(setCurrentQuestion({
        question_id: questionResponse.question.question_id,
        question_text: questionResponse.question.question_text,
        options: questionResponse.question.options,
        question_image: questionResponse.question.question_image,
        current_response: questionResponse.current_response,
        question_index: questionResponse.question_index,
        total_questions: questionResponse.total_questions,
      }));
    } catch (error) {
      console.error('❌ Error loading question:', error);
      dispatch(setError(error instanceof Error ? error.message : 'Failed to load question'));
    }
  };

  const handleAnswerSelect = async (answer: string) => {
    if (!testAttempt.currentQuestion || isSubmitting) return;
    
    setSelectedAnswer(answer);
    setIsSubmitting(true);
    
    try {
      // Submit answer to backend
      await submitAnswer(
        user.uid,
        organizationId,
        attemptId as string,
        testAttempt.currentQuestion.question_id,
        answer,
        testAttempt.currentQuestionIndex
      );
      
      // Update answer in Redux
      dispatch(setAnswer({
        questionIndex: testAttempt.currentQuestionIndex,
        answer: answer,
      }));
      
      console.log('✅ Answer submitted:', answer);
    } catch (error) {
      console.error('❌ Error submitting answer:', error);
      // Don't show error to user for answer submission, just log it
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePreviousQuestion = () => {
    if (testAttempt.currentQuestionIndex > 0) {
      dispatch(navigateToQuestion(testAttempt.currentQuestionIndex - 1));
    }
  };

  const handleNextQuestion = () => {
    if (testAttempt.currentQuestion && testAttempt.currentQuestionIndex < testAttempt.currentQuestion.total_questions - 1) {
      dispatch(navigateToQuestion(testAttempt.currentQuestionIndex + 1));
    }
  };

  const handleSubmitTest = () => {
    Alert.alert(
      'Submit Test',
      'Are you sure you want to submit your test? You cannot change your answers after submission.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Submit',
          onPress: submitTestFinal,
        },
      ]
    );
  };

  const submitTestFinal = async () => {
    try {
      dispatch(setLoading(true));
      
      // Submit attempt to backend
      await submitAttempt(user.uid, organizationId, attemptId as string);
      
      // Mark test as ended in Redux
      dispatch(endTest());
      
      console.log('✅ Test submitted successfully');
      
      // Navigate to results or tests screen
      Alert.alert(
        'Test Submitted',
        'Your test has been submitted successfully. You can view your results in the test series.',
        [
          {
            text: 'OK',
            onPress: () => {
              dispatch(clearTestSession());
              router.replace('/');
            },
          },
        ]
      );
    } catch (error) {
      console.error('❌ Error submitting test:', error);
      dispatch(setError(error instanceof Error ? error.message : 'Failed to submit test'));
      Alert.alert('Error', 'Failed to submit test. Please try again.');
    }
  };

  const handleExitTest = () => {
    dispatch(clearTestSession());
    router.replace('/');
  };

  const formatTime = (seconds: number | null): string => {
    if (!seconds) return '00:00';
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    if (hours > 0) {
      return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getTimeColor = () => {
    if (!testAttempt.timeRemaining) return colors.neutral300;
    const totalTime = (testAttempt.currentAttempt?.duration || 0) * 60;
    const timeRatio = testAttempt.timeRemaining / totalTime;
    
    if (timeRatio < 0.1) return colors.rose; // Less than 10% time left
    if (timeRatio < 0.25) return '#ff9500'; // Less than 25% time left
    return colors.white; // Changed from green to white for visibility
  };

  const renderQuestionNavigationModal = () => {
    if (!testAttempt.currentQuestion) return null;

    const totalQuestions = testAttempt.currentQuestion.total_questions;
    const questionsPerRow = 4;
    const rows = Math.ceil(totalQuestions / questionsPerRow);

    return (
      <Modal
        visible={showQuestionNavigation}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowQuestionNavigation(false)}
      >
        <TouchableOpacity 
          style={styles.questionNavOverlay}
          activeOpacity={1}
          onPress={() => setShowQuestionNavigation(false)}
        >
          <TouchableOpacity 
            style={styles.questionNavContent}
            activeOpacity={1}
            onPress={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <View style={styles.questionNavHeader}>
              <Text style={styles.questionNavTitle}>Question Navigation</Text>
              <TouchableOpacity
                style={styles.questionNavCloseButton}
                onPress={() => setShowQuestionNavigation(false)}
              >
                <Ionicons name="close" size={24} color={colors.neutral600} />
              </TouchableOpacity>
            </View>

            {/* Question Grid */}
            <ScrollView style={styles.questionNavGrid} contentContainerStyle={styles.questionNavGridContent}>
              {Array.from({ length: rows }, (_, rowIndex) => (
                <View key={rowIndex} style={styles.questionNavRow}>
                  {Array.from({ length: questionsPerRow }, (_, colIndex) => {
                    const questionNum = rowIndex * questionsPerRow + colIndex + 1;
                    if (questionNum > totalQuestions) return null;
                    
                    const questionIndex = questionNum - 1;
                    const isCurrentQuestion = questionIndex === testAttempt.currentQuestionIndex;
                    const isAnswered = testAttempt.answers[questionIndex] != null;
                    
                    return (
                      <TouchableOpacity
                        key={questionNum}
                        style={[
                          styles.questionNavButton,
                          isCurrentQuestion && styles.questionNavButtonCurrent,
                          isAnswered && !isCurrentQuestion && styles.questionNavButtonAnswered,
                        ]}
                        onPress={() => {
                          dispatch(navigateToQuestion(questionIndex));
                          setShowQuestionNavigation(false);
                        }}
                      >
                        <Text style={[
                          styles.questionNavButtonText,
                          isCurrentQuestion && styles.questionNavButtonTextCurrent,
                          isAnswered && !isCurrentQuestion && styles.questionNavButtonTextAnswered,
                        ]}>
                          {questionNum}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              ))}
            </ScrollView>

            {/* Legend */}
            <View style={styles.questionNavLegend}>
              <View style={styles.questionNavLegendItem}>
                <View style={[styles.questionNavLegendIcon, styles.questionNavButtonCurrent]} />
                <Text style={styles.questionNavLegendText}>Current Question</Text>
              </View>
              <View style={styles.questionNavLegendItem}>
                <View style={[styles.questionNavLegendIcon, styles.questionNavButtonAnswered]} />
                <Text style={styles.questionNavLegendText}>Answered</Text>
              </View>
              <View style={styles.questionNavLegendItem}>
                <View style={[styles.questionNavLegendIcon, styles.questionNavButtonNotAnswered]} />
                <Text style={styles.questionNavLegendText}>Not Answered</Text>
              </View>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    );
  };

  if (testAttempt.loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading Test...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!testAttempt.currentQuestion) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle" size={48} color={colors.rose} />
          <Text style={styles.errorTitle}>Unable to Load Question</Text>
          <Text style={styles.errorMessage}>
            {testAttempt.error || 'Please check your connection and try again.'}
          </Text>
          <TouchableOpacity style={styles.retryButton} onPress={() => router.replace('/')}>
            <Text style={styles.retryText}>Back to Tests</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={colors.primary} />
      
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top }]}>
        <View style={styles.headerContent}>
          <View style={styles.testInfo}>
            <Text style={styles.testName} numberOfLines={1}>
              {testAttempt.testDetails?.name || 'Test'}
            </Text>
            <Text style={styles.questionCounter}>
              Question {testAttempt.currentQuestionIndex + 1} of {testAttempt.currentQuestion.total_questions}
            </Text>
          </View>
          
          <View style={styles.headerRightSection}>
            <TouchableOpacity 
              style={styles.questionNavTrigger}
              onPress={() => setShowQuestionNavigation(true)}
            >
              <Ionicons name="grid" size={16} color={colors.white} />
            </TouchableOpacity>
            
            <View style={styles.timerContainer}>
              <Ionicons name="time" size={16} color={colors.white} />
              <Text style={[styles.timerText, { color: getTimeColor() }]}>
                {formatTime(testAttempt.timeRemaining)}
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* Question Content */}
      <ScrollView style={styles.questionContainer} contentContainerStyle={styles.questionContent}>
        {/* Question Progress Bar */}
        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View 
              style={[
                styles.progressFill, 
                { width: `${((testAttempt.currentQuestionIndex + 1) / testAttempt.currentQuestion.total_questions) * 100}%` }
              ]} 
            />
          </View>
          <Text style={styles.progressText}>
            {testAttempt.currentQuestionIndex + 1} of {testAttempt.currentQuestion.total_questions}
          </Text>
        </View>

        <View style={styles.questionCard}>
          <View style={styles.questionHeader}>
            <View style={styles.questionNumberBadge}>
              <Text style={styles.questionNumberText}>
                Q{testAttempt.currentQuestionIndex + 1}
              </Text>
            </View>
            {selectedAnswer && (
              <View style={styles.answeredBadge}>
                <Ionicons name="checkmark-circle" size={16} color={colors.green} />
                <Text style={styles.answeredText}>Answered</Text>
              </View>
            )}
          </View>
          
          <Text style={styles.questionText}>
            {testAttempt.currentQuestion.question_text}
          </Text>
          
          {testAttempt.currentQuestion.question_image && (
            <View style={styles.imageContainer}>
              <View style={styles.imageIcon}>
                <Ionicons name="image" size={24} color={colors.primary} />
              </View>
              <Text style={styles.imageText}>Image attached</Text>
            </View>
          )}
        </View>

        {/* Answer Options */}
        {testAttempt.currentQuestion.options.length > 0 ? (
          <View style={styles.optionsContainer}>
            <Text style={styles.optionsTitle}>Choose the correct answer:</Text>
            {testAttempt.currentQuestion.options.map((option, index) => {
              const optionLabel = String.fromCharCode(65 + index); // A, B, C, D...
              const isSelected = selectedAnswer === optionLabel;
              
              return (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.optionButton, 
                    isSelected && styles.optionButtonSelected,
                    isSubmitting && styles.optionButtonDisabled
                  ]}
                  onPress={() => handleAnswerSelect(optionLabel)}
                  disabled={isSubmitting}
                  activeOpacity={0.7}
                >
                  <View style={[styles.optionLabel, isSelected && styles.optionLabelSelected]}>
                    <Text style={[styles.optionLabelText, isSelected && styles.optionLabelTextSelected]}>
                      {optionLabel}
                    </Text>
                  </View>
                  <Text style={[styles.optionText, isSelected && styles.optionTextSelected]}>
                    {option}
                  </Text>
                  {isSubmitting && isSelected && (
                    <View style={styles.submittingIndicator}>
                      <Text style={styles.submittingText}>Saving...</Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        ) : (
          <View style={styles.openAnswerContainer}>
            <Text style={styles.openAnswerNote}>
              This is an open-ended question. Please write your answer and then select "Mark as Answered".
            </Text>
            <TouchableOpacity
              style={[styles.markAnsweredButton, selectedAnswer && styles.markAnsweredButtonSelected]}
              onPress={() => handleAnswerSelect('ANSWERED')}
            >
              <Text style={[styles.markAnsweredText, selectedAnswer && styles.markAnsweredTextSelected]}>
                {selectedAnswer ? 'Marked as Answered' : 'Mark as Answered'}
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* Navigation Footer */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.navButton, testAttempt.currentQuestionIndex === 0 && styles.navButtonDisabled]}
          onPress={handlePreviousQuestion}
          disabled={testAttempt.currentQuestionIndex === 0}
        >
          <Ionicons name="chevron-back" size={20} color={testAttempt.currentQuestionIndex === 0 ? colors.neutral400 : colors.primary} />
          <Text style={[styles.navButtonText, testAttempt.currentQuestionIndex === 0 && styles.navButtonTextDisabled]}>
            Previous
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.submitButton} onPress={handleSubmitTest}>
          <Text style={styles.submitButtonText}>Submit Test</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.navButton, testAttempt.currentQuestionIndex >= testAttempt.currentQuestion.total_questions - 1 && styles.navButtonDisabled]}
          onPress={handleNextQuestion}
          disabled={testAttempt.currentQuestionIndex >= testAttempt.currentQuestion.total_questions - 1}
        >
          <Text style={[styles.navButtonText, testAttempt.currentQuestionIndex >= testAttempt.currentQuestion.total_questions - 1 && styles.navButtonTextDisabled]}>
            Next
          </Text>
          <Ionicons name="chevron-forward" size={20} color={testAttempt.currentQuestionIndex >= testAttempt.currentQuestion.total_questions - 1 ? colors.neutral400 : colors.primary} />
        </TouchableOpacity>
      </View>
      
      {renderQuestionNavigationModal()}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.neutral50,
  },
  header: {
    backgroundColor: colors.primary,
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  testInfo: {
    flex: 1,
  },
  testName: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.white,
    marginBottom: 4,
  },
  questionCounter: {
    fontSize: 14,
    color: colors.white + 'DD',
  },
  timerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.white + '20',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  timerText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.white,
  },
  headerRightSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  questionNavTrigger: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.white + '20',
    justifyContent: 'center',
    alignItems: 'center',
  },
  questionContainer: {
    flex: 1,
  },
  questionContent: {
    padding: 20,
    paddingBottom: 100,
  },
  progressContainer: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.neutral200,
  },
  progressBar: {
    height: 6,
    backgroundColor: colors.neutral200,
    borderRadius: 3,
    marginBottom: 8,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: 3,
  },
  progressText: {
    fontSize: 12,
    color: colors.neutral600,
    textAlign: 'center',
    fontWeight: '500',
  },
  questionCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 24,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: colors.neutral200,
    shadowColor: colors.neutral900,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  questionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  questionNumberBadge: {
    backgroundColor: colors.primary + '15',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.primary + '30',
  },
  questionNumberText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary,
  },
  answeredBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.green + '15',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  answeredText: {
    fontSize: 12,
    color: colors.green,
    fontWeight: '500',
  },
  questionText: {
    fontSize: 16,
    lineHeight: 24,
    color: colors.neutral900,
  },
  imageContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    padding: 16,
    backgroundColor: colors.primary + '10',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.primary + '20',
  },
  imageIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.white,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  imageText: {
    flex: 1,
    fontSize: 14,
    color: colors.primary,
    fontWeight: '500',
  },
  optionsContainer: {
    gap: 12,
  },
  optionsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.neutral800,
    marginBottom: 16,
  },
  optionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 20,
    borderWidth: 2,
    borderColor: colors.neutral200,
    shadowColor: colors.neutral900,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  optionButtonSelected: {
    borderColor: colors.green,
    backgroundColor: colors.green + '10',
  },
  optionButtonDisabled: {
    opacity: 0.7,
  },
  optionLabel: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.neutral200,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  optionLabelSelected: {
    backgroundColor: colors.green,
  },
  optionLabelText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.neutral600,
  },
  optionLabelTextSelected: {
    color: colors.white,
  },
  optionText: {
    flex: 1,
    fontSize: 14,
    color: colors.neutral900,
    lineHeight: 20,
  },
  optionTextSelected: {
    color: colors.primary,
    fontWeight: '500',
  },
  openAnswerContainer: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.neutral200,
    alignItems: 'center',
  },
  openAnswerNote: {
    fontSize: 14,
    color: colors.neutral600,
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 20,
  },
  markAnsweredButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.white,
  },
  markAnsweredButtonSelected: {
    backgroundColor: colors.primary,
  },
  markAnsweredText: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.primary,
  },
  markAnsweredTextSelected: {
    color: colors.white,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.white,
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: colors.neutral200,
  },
  navButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  navButtonDisabled: {
    opacity: 0.5,
  },
  navButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.primary,
  },
  navButtonTextDisabled: {
    color: colors.neutral400,
  },
  submitButton: {
    backgroundColor: colors.rose,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  submitButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.white,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: colors.neutral600,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.neutral900,
    marginTop: 16,
    marginBottom: 8,
  },
  errorMessage: {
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
    borderRadius: 8,
  },
  retryText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.white,
  },
  // Question Navigation Modal Styles
  questionNavOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  questionNavContent: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 20,
    width: '90%',
    maxHeight: '80%',
  },
  questionNavHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral200,
  },
  questionNavTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.neutral900,
  },
  questionNavCloseButton: {
    padding: 4,
  },
  questionNavGrid: {
    maxHeight: 400,
  },
  questionNavGridContent: {
    paddingBottom: 20,
  },
  questionNavRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 12,
  },
  questionNavButton: {
    width: 50,
    height: 50,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.neutral200,
    borderWidth: 1,
    borderColor: colors.neutral300,
  },
  questionNavButtonCurrent: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  questionNavButtonAnswered: {
    backgroundColor: colors.green,
    borderColor: colors.green,
  },
  questionNavButtonNotAnswered: {
    backgroundColor: colors.neutral200,
    borderColor: colors.neutral300,
  },
  questionNavButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.neutral700,
  },
  questionNavButtonTextCurrent: {
    color: colors.white,
  },
  questionNavButtonTextAnswered: {
    color: colors.white,
  },
  questionNavLegend: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: colors.neutral200,
  },
  questionNavLegendItem: {
    alignItems: 'center',
    flex: 1,
  },
  questionNavLegendIcon: {
    width: 20,
    height: 20,
    borderRadius: 4,
    marginBottom: 6,
  },
  questionNavLegendText: {
    fontSize: 12,
    color: colors.neutral600,
    textAlign: 'center',
  },
  selectedIndicator: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: colors.primary,
    borderRadius: 10,
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submittingIndicator: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
  },
  submittingText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '500',
  },
});