import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { TestSeries } from '../../services/testSeriesService';

interface TestSeriesState {
  testSeries: TestSeries[];
  loading: boolean;
  error: string | null;
}

const initialState: TestSeriesState = {
  testSeries: [],
  loading: false,
  error: null,
};

const testSeriesSlice = createSlice({
  name: 'testSeries',
  initialState,
  reducers: {
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.loading = action.payload;
      state.error = null;
    },
    
    setError: (state, action: PayloadAction<string>) => {
      state.error = action.payload;
      state.loading = false;
    },
    
    setTestSeries: (state, action: PayloadAction<TestSeries[]>) => {
      state.testSeries = action.payload;
      state.loading = false;
      state.error = null;
    },
    
    clearTestSeries: (state) => {
      state.testSeries = [];
      state.loading = false;
      state.error = null;
    },
  },
});

export const {
  setLoading,
  setError,
  setTestSeries,
  clearTestSeries,
} = testSeriesSlice.actions;

export default testSeriesSlice.reducer;