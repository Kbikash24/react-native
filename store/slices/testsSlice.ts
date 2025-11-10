import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Test, TestsInSeriesResponse } from '@/services/testsService';

export interface TestsState {
  currentTestSeries: {
    test_series_id: string;
    test_series_name: string;
    test_series_description: string;
  } | null;
  tests: Test[];
  loading: boolean;
  error: string | null;
  total_tests: number;
}

const initialState: TestsState = {
  currentTestSeries: null,
  tests: [],
  loading: false,
  error: null,
  total_tests: 0,
};

const testsSlice = createSlice({
  name: 'tests',
  initialState,
  reducers: {
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.loading = action.payload;
    },
    setTests: (state, action: PayloadAction<TestsInSeriesResponse>) => {
      state.currentTestSeries = {
        test_series_id: action.payload.test_series_id,
        test_series_name: action.payload.test_series_name,
        test_series_description: action.payload.test_series_description,
      };
      state.tests = action.payload.tests;
      state.total_tests = action.payload.total_tests;
      state.loading = false;
      state.error = null;
    },
    setError: (state, action: PayloadAction<string>) => {
      state.error = action.payload;
      state.loading = false;
    },
    clearTests: (state) => {
      state.currentTestSeries = null;
      state.tests = [];
      state.total_tests = 0;
      state.error = null;
      state.loading = false;
    },
  },
});

export const {
  setLoading,
  setTests,
  setError,
  clearTests,
} = testsSlice.actions;

export default testsSlice.reducer;