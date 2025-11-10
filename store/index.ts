import { configureStore } from '@reduxjs/toolkit';
import userReducer from './slices/userSlice';
import organizationReducer from './slices/organizationSlice';
import testSeriesReducer from './slices/testSeriesSlice';
import testsReducer from './slices/testsSlice';
import testAttemptReducer from './slices/testAttemptSlice';

export const store = configureStore({
  reducer: {
    user: userReducer,
    organization: organizationReducer,
    testSeries: testSeriesReducer,
    tests: testsReducer,
    testAttempt: testAttemptReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: ['persist/PERSIST'],
      },
    }),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;