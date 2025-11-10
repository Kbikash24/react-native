import { StyleSheet, Text, View } from "react-native";
import React from "react";
import { Stack } from "expo-router";
import { AuthProvider } from "@/lib/AuthContext";
import ReduxProvider from "@/store/ReduxProvider";

const _layout = () => {
  return (
    <ReduxProvider>
      <AuthProvider>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(tabs)" />
        </Stack>
      </AuthProvider>
    </ReduxProvider>
  );
};

export default _layout;

const styles = StyleSheet.create({});
