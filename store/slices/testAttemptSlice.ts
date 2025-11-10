import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { AttemptData, TestDetails } from '@/services/testAttemptService';

export interface TestAttemptState {
  // Test session data
  currentAttempt: AttemptData | null;
  testDetails: TestDetails | null;
  attemptId: string | null;
  
  // Current question state
  currentQuestion: {
    question_id: string;
    question_text: string;
    options: string[];
    question_image: string;
    current_response: string | null;
    question_index: number;
    total_questions: number;
  } | null;
  
  // Timer state
  startTime: number | null;
  timeRemaining: number | null; // in seconds
  isTimerActive: boolean;
  
  // Test state
  isTestActive: boolean;
  loading: boolean;
  error: string | null;
  
  // Navigation
  currentQuestionIndex: number;
  answers: Record<number, string>; // questionIndex -> answer
}

const initialState: TestAttemptState = {
  currentAttempt: null,
  testDetails: null,
  attemptId: null,
  currentQuestion: null,
  startTime: null,
  timeRemaining: null,
  isTimerActive: false,
  isTestActive: false,
  loading: false,
  error: null,
  currentQuestionIndex: 0,
  answers: {},
};

const testAttemptSlice = createSlice({
  name: 'testAttempt',
  initialState,
  reducers: {
    // Loading states
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.loading = action.payload;
    },
    
    setError: (state, action: PayloadAction<string>) => {
      state.error = action.payload;
      state.loading = false;
    },
    
    clearError: (state) => {
      state.error = null;
    },
    
    // Test setup
    setTestSession: (state, action: PayloadAction<{ attemptData: AttemptData; testDetails: TestDetails; attemptId: string }>) => {
      const { attemptData, testDetails, attemptId } = action.payload;
      state.currentAttempt = attemptData;
      state.testDetails = testDetails;
      state.attemptId = attemptId;
      state.currentQuestionIndex = attemptData.current_question_index;
      state.timeRemaining = attemptData.duration * 60; // Convert minutes to seconds
      state.loading = false;
      state.error = null;
    },
    
    // Test start/stop
    startTest: (state, action: PayloadAction<number>) => {
      state.startTime = action.payload;
      state.isTestActive = true;
      state.isTimerActive = true;
      if (state.currentAttempt) {
        state.currentAttempt.start_time = action.payload;
        state.currentAttempt.status = 'in_progress';
      }
    },
    
    endTest: (state) => {
      state.isTestActive = false;
      state.isTimerActive = false;
      if (state.currentAttempt) {
        state.currentAttempt.status = 'completed';
        state.currentAttempt.end_time = Date.now() / 1000;
      }
    },
    
    // Timer management
    setTimeRemaining: (state, action: PayloadAction<number>) => {
      state.timeRemaining = action.payload;
    },
    
    decrementTime: (state) => {
      if (state.timeRemaining && state.timeRemaining > 0) {
        state.timeRemaining -= 1;
      }
      if (state.timeRemaining === 0) {
        state.isTimerActive = false;
        state.isTestActive = false;
      }
    },
    
    pauseTimer: (state) => {
      state.isTimerActive = false;
    },
    
    resumeTimer: (state) => {
      state.isTimerActive = true;
    },
    
    // Question navigation
    setCurrentQuestion: (state, action: PayloadAction<{
      question_id: string;
      question_text: string;
      options: string[];
      question_image: string;
      current_response: string | null;
      question_index: number;
      total_questions: number;
    }>) => {
      state.currentQuestion = action.payload;
      state.currentQuestionIndex = action.payload.question_index;
      state.loading = false;
    },
    
    navigateToQuestion: (state, action: PayloadAction<number>) => {
      if (action.payload >= 0 && state.currentAttempt && action.payload < state.currentAttempt.total_questions) {
        state.currentQuestionIndex = action.payload;
        if (state.currentAttempt) {
          state.currentAttempt.current_question_index = action.payload;
        }
      }
    },
    
    // Answer management
    setAnswer: (state, action: PayloadAction<{ questionIndex: number; answer: string }>) => {
      const { questionIndex, answer } = action.payload;
      state.answers[questionIndex] = answer;
      
      // Update current question response if it's the current question
      if (state.currentQuestion && state.currentQuestion.question_index === questionIndex) {
        state.currentQuestion.current_response = answer;
      }
      
      // Update attempt responses
      if (state.currentAttempt && state.currentQuestion) {
        state.currentAttempt.responses[state.currentQuestion.question_id] = answer;
      }
    },
    
    // Clear all attempt data
    clearTestSession: (state) => {
      return initialState;
    },
    
    // Update attempt data
    updateAttemptData: (state, action: PayloadAction<Partial<AttemptData>>) => {
      if (state.currentAttempt) {
        state.currentAttempt = { ...state.currentAttempt, ...action.payload };
      }
    },
  },
});

export const {
  setLoading,
  setError,
  clearError,
  setTestSession,
  startTest,
  endTest,
  setTimeRemaining,
  decrementTime,
  pauseTimer,
  resumeTimer,
  setCurrentQuestion,
  navigateToQuestion,
  setAnswer,
  clearTestSession,
  updateAttemptData,
} = testAttemptSlice.actions;

export default testAttemptSlice.reducer;