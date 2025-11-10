import { GoogleAuthProvider, signOut as firebaseSignOut, getAuth, onAuthStateChanged, signInWithCredential } from '@react-native-firebase/auth';
import { GoogleSignin, GoogleSigninButton } from '@react-native-google-signin/google-signin';
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';


GoogleSignin.configure({
  webClientId: '488625113062-kk00du8lu4joj6lpfimr1mjdmvoonged.apps.googleusercontent.com',
});

const GoogleAuth = () => {
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(getAuth(), (user) => {
      setUser(user);
      if (user) {
        console.log('User signed in:', {
          uid: user.uid,
          displayName: user.displayName,
          email: user.email,
          photoURL: user.photoURL,
          emailVerified: user.emailVerified,
        });
      } else {
        console.log('User signed out');
      }
    });
    return unsubscribe;
  }, []);

  const signIn = async () => {
    let idToken;
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  // Get the users ID token
  const signInResult = await GoogleSignin.signIn();

  // Try the new style of google-sign in result, from v13+ of that module
  idToken = signInResult.data?.idToken;
  console.log('ID Token:', idToken);
  if (!idToken) {
    throw new Error('No ID token found');
  }

  // Create a Google credential with the token
  const googleCredential = GoogleAuthProvider.credential(idToken);

  // Sign-in the user with the credential
  return signInWithCredential(getAuth(), googleCredential);
};

const signOut = async () => {
  try {
    await GoogleSignin.signOut();
    await firebaseSignOut(getAuth());
    console.log('User signed out successfully');
  } catch (error) {
    console.error(error);
  }
};
  return (
    <View style={styles.container}>
      {user ? (
        <Pressable onPress={() => signOut()} style={styles.signOutButton}>
          <Text style={styles.signOutText}>Sign Out</Text>
        </Pressable>
      ) : (
        <View style={styles.buttonContainer}>
          <GoogleSigninButton
            size={GoogleSigninButton.Size.Wide}
            color={GoogleSigninButton.Color.Dark}
            onPress={() => {
              signIn();
              // initiate sign in
            }}
          />
        </View>
      )}
    </View>
  )
}

export default GoogleAuth
const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 20,
  },
  buttonContainer: {
    borderRadius: 8,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  signOutButton: {
    marginTop: 20,
    backgroundColor: '#4285F4', // Google's blue color
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  signOutText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
  },
})