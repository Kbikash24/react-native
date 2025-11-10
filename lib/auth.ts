import auth from '@react-native-firebase/auth';

// Sign up with email and password
export const doCreateUserWithEmailAndPassword = async (email: string, password: string) => {
  return auth().createUserWithEmailAndPassword(email, password);
};

// Sign in with email and password
export const doSignInWithEmailAndPassword = async (email: string, password: string) => {
  return auth().signInWithEmailAndPassword(email, password);
};

// Sign in with Google
export const doSignInWithGoogle = async (idToken: string) => {
  const credential = auth.GoogleAuthProvider.credential(idToken);
  return auth().signInWithCredential(credential);
};

// Sign out
export const doSignOut = () => {
  return auth().signOut();
};