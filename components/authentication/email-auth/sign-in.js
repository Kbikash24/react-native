import React, { useState } from "react";
import {
    Dimensions,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";

import {
    getAuth,
    signInWithEmailAndPassword,
} from "firebase/auth";
import ForgotPassword from "./forgot-password";

// NativeWind, UniStyles - CSS Styling

// Cursor, Windsurf, Codex CLI - AI Coding Tools

const SignIn = ({ setAuthScreen }) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);

  const [showForgotPassword, setShowForgotPassword] = useState(false);

  const handleSignIn = async () => {
    signInWithEmailAndPassword(getAuth(), email, password)
      .then((e) => {
        alert(`User signed in!: ${e.user.uid}`);

        e.user.getIdToken()
      })
      .catch((error) => {
        if (error.code === "auth/invalid-email") {
          alert("That email address is invalid!");
        }

        if (error.code === "auth/weak-password") {
          alert("Password is weak");
        }

        console.error(error);
      });
  };

  if (showForgotPassword) {
    return <ForgotPassword setShowForgotPassword={setShowForgotPassword} />;
  } else {
    return (
      <View
        style={{
          justifyContent: "center",
          alignItems: "center",
          height: Dimensions.get("screen").height * 0.9,
        }}
      >
        <Text>Sign In</Text>

        <TextInput
          value={email}
          onChangeText={(e) => {
            setEmail(e);
          }}
          placeholder="Email"
          style={styles.input}
        />

        <TextInput
          value={password}
          onChangeText={(e) => {
            setPassword(e);
          }}
          placeholder="Password"
          secureTextEntry={!showPassword}
          style={styles.input}
        />

        <Pressable style={styles.button} onPress={handleSignIn}>
          <Text>Sign In</Text>
        </Pressable>

        <View
          style={{
            alignItems: "flex-end",
            width: Dimensions.get("screen").width * 0.9,
          }}
        >
          <Pressable
            onPress={() => {
              setAuthScreen("Sign Up");
            }}
          >
            <Text>Sign Up</Text>
          </Pressable>
        </View>

        <View
          style={{
            alignItems: "flex-end",
            width: Dimensions.get("screen").width * 0.9,
            marginVertical: 10,
          }}
        >
          <Pressable
            onPress={() => {
              setShowPassword(!showPassword);
            }}
          >
            <Text>Toggle Show Password</Text>
          </Pressable>
        </View>

        <View
          style={{
            alignItems: "center",
            width: Dimensions.get("screen").width * 0.9,
          }}
        >
          <Pressable
            onPress={() => {
              setShowForgotPassword(true);
            }}
          >
            <Text>Forgot Password</Text>
          </Pressable>
        </View>
      </View>
    );
  }
};

export default SignIn;

const styles = StyleSheet.create({
  input: {
    borderWidth: 1,
    borderRadius: 10,
    borderColor: "grey",
    width: Dimensions.get("screen").width * 0.9,
    padding: 15,
    marginVertical: 10,
  },

  button: {
    borderWidth: 1,
    borderRadius: 10,
    borderColor: "grey",
    width: Dimensions.get("screen").width * 0.9,
    padding: 15,
    marginVertical: 10,
    justifyContent: "center",
    alignItems: "center",
  },
});