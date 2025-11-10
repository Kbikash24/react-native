import {
  Dimensions,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import React from "react";
import { ScreenWrapperProps } from "@/types";
import { colors } from "@/constants/theme";

const { height } = Dimensions.get("window");

const ScreenWrapper = ({ style, children }: ScreenWrapperProps) => {
  // Reduce default top spacing: use a smaller fraction on iOS
  // and prefer the StatusBar height on Android (falls back to 20).
  const iosPadding = Math.min(40, height * 0.04); // cap to avoid too-large gaps on tall devices
  const androidPadding = StatusBar.currentHeight ?? 20;
  const paddingTop = Platform.OS === "ios" ? iosPadding : androidPadding;

  return (
    <View
      style={[
        {
          paddingTop,
          flex: 1,
          backgroundColor: colors.neutral900,
        },
        style,
      ]}
    >
      <StatusBar barStyle="light-content" />
      {children}
    </View>
  );
};

export default ScreenWrapper;

const styles = StyleSheet.create({});