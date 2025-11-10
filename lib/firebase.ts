import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';

// Your Firebase config from Firebase Console
const firebaseConfig = {
  apiKey: "AIzaSyAEpLbkrkto0uahi5wDXApC-G7J8X5Ob6Y",
  authDomain: "psquared-463805.firebaseapp.com",
  projectId: "psquared-463805",
  storageBucket: "psquared-463805.appspot.com",
  messagingSenderId: "582546076",
  appId: "1:582546076:web:df57754a8e88b65cf8b359"
};



// Initialize Firebase (only once)
if (!getApps().length) {
  initializeApp(firebaseConfig);
}

export const auth = getAuth();