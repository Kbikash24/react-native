import { apiCall, API_ENDPOINTS } from './api';

// Test Attempt Interfaces
export interface StartTestPayload {
  org_id: string;
  user_id: string;
  test_id: string;
}

export interface StartTestResponse {
  attempt_id: string;
  existing: boolean;
  attempt_data: AttemptData;
}

export interface AttemptData {
  test_id: string;
  user_id: string;
  org_id: string;
  test_name: string;
  total_marks: number;
  duration: number;
  question_order: string[];
  total_questions: number;
  responses: Record<string, any>;
  status: string;
  created_at: number;
  start_time: number | null;
  end_time: number | null;
  current_question_index: number;
  score: number | null;
}

export interface TestDetails {
  test_id: string;
  name: string;
  questions_count: number;
  created_at: number;
  test_series: string;
  created_by: {
    owner_uid: string;
    email: string;
    name: string;
  };
}

export interface GetAttemptPayload {
  org_id: string;
  user_id: string;
  attempt_id: string;
}

export interface GetAttemptResponse {
  attempt_data: AttemptData;
  test_details: TestDetails;
}

export interface StartAttemptPayload {
  org_id: string;
  user_id: string;
  attempt_id: string;
}

export interface StartAttemptResponse {
  success: string;
  start_time: number;
}

export interface GetQuestionPayload {
  org_id: string;
  user_id: string;
  attempt_id: string;
  question_index: number;
}

export interface Question {
  question_id: string;
  question_text: string;
  options: string[];
  question_image: string;
}

export interface GetQuestionResponse {
  question: Question;
  current_response: string | null;
  question_index: number;
  total_questions: number;
}

export interface SubmitAnswerPayload {
  org_id: string;
  user_id: string;
  attempt_id: string;
  question_id: string;
  answer: string;
  question_index: number;
}

export interface SubmitAnswerResponse {
  success: string;
}

export interface SubmitAttemptPayload {
  org_id: string;
  user_id: string;
  attempt_id: string;
}

export interface SubmitAttemptResponse {
  success: string;
}

// API Service Functions
export const startTest = async (
  userId: string,
  orgId: string,
  testId: string
): Promise<StartTestResponse> => {
  const payload: StartTestPayload = {
    org_id: orgId,
    user_id: userId,
    test_id: testId,
  };

  console.log('🚀 Starting test:', payload);

  try {
    const response = await apiCall(
      API_ENDPOINTS.START_TEST,
      'POST',
      payload
    ) as StartTestResponse;

    console.log('✅ Test started successfully:', response);
    return response;
  } catch (error) {
    console.error('❌ Error starting test:', error);
    throw error;
  }
};

export const getAttempt = async (
  userId: string,
  orgId: string,
  attemptId: string
): Promise<GetAttemptResponse> => {
  const payload: GetAttemptPayload = {
    org_id: orgId,
    user_id: userId,
    attempt_id: attemptId,
  };

  console.log('📋 Getting attempt data:', payload);

  try {
    const response = await apiCall(
      API_ENDPOINTS.GET_ATTEMPT,
      'POST',
      payload
    ) as GetAttemptResponse;

    console.log('✅ Attempt data retrieved:', response);
    return response;
  } catch (error) {
    console.error('❌ Error getting attempt:', error);
    throw error;
  }
};

export const startAttempt = async (
  userId: string,
  orgId: string,
  attemptId: string
): Promise<StartAttemptResponse> => {
  const payload: StartAttemptPayload = {
    org_id: orgId,
    user_id: userId,
    attempt_id: attemptId,
  };

  console.log('▶️ Starting attempt:', payload);

  try {
    const response = await apiCall(
      API_ENDPOINTS.START_ATTEMPT,
      'POST',
      payload
    ) as StartAttemptResponse;

    console.log('✅ Attempt started successfully:', response);
    return response;
  } catch (error) {
    console.error('❌ Error starting attempt:', error);
    throw error;
  }
};

export const getAttemptQuestion = async (
  userId: string,
  orgId: string,
  attemptId: string,
  questionIndex: number
): Promise<GetQuestionResponse> => {
  const payload: GetQuestionPayload = {
    org_id: orgId,
    user_id: userId,
    attempt_id: attemptId,
    question_index: questionIndex,
  };

  console.log('❓ Getting question:', payload);

  try {
    const response = await apiCall(
      API_ENDPOINTS.GET_ATTEMPT_QUESTION,
      'POST',
      payload
    ) as GetQuestionResponse;

    console.log('✅ Question retrieved:', response);
    return response;
  } catch (error) {
    console.error('❌ Error getting question:', error);
    throw error;
  }
};

export const submitAnswer = async (
  userId: string,
  orgId: string,
  attemptId: string,
  questionId: string,
  answer: string,
  questionIndex: number
): Promise<SubmitAnswerResponse> => {
  const payload: SubmitAnswerPayload = {
    org_id: orgId,
    user_id: userId,
    attempt_id: attemptId,
    question_id: questionId,
    answer: answer,
    question_index: questionIndex,
  };

  console.log('💾 Submitting answer:', payload);

  try {
    const response = await apiCall(
      API_ENDPOINTS.SUBMIT_ANSWER,
      'POST',
      payload
    ) as SubmitAnswerResponse;

    console.log('✅ Answer submitted successfully:', response);
    return response;
  } catch (error) {
    console.error('❌ Error submitting answer:', error);
    throw error;
  }
};

export const submitAttempt = async (
  userId: string,
  orgId: string,
  attemptId: string
): Promise<SubmitAttemptResponse> => {
  const payload: SubmitAttemptPayload = {
    org_id: orgId,
    user_id: userId,
    attempt_id: attemptId,
  };

  console.log('🏁 Submitting attempt:', payload);

  try {
    const response = await apiCall(
      API_ENDPOINTS.SUBMIT_ATTEMPT,
      'POST',
      payload
    ) as SubmitAttemptResponse;

    console.log('✅ Attempt submitted successfully:', response);
    return response;
  } catch (error) {
    console.error('❌ Error submitting attempt:', error);
    throw error;
  }
};