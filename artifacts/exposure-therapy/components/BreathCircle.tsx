"use no memo";
import React, { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { useColors } from "@/hooks/useColors";

interface BreathCircleProps {
  accentColor: string;
  instruction: string;
  size?: number;
}

export function BreathCircle({ accentColor, instruction, size = 160 }: BreathCircleProps) {
  const colors = useColors();
  const scale = useSharedValue(1);
  const opacity = useSharedValue(0.4);

  useEffect(() => {
    scale.value = withRepeat(
      withSequence(
        withTiming(1.25, { duration: 4000, easing: Easing.inOut(Easing.sine) }),
        withTiming(1, { duration: 4000, easing: Easing.inOut(Easing.sine) })
      ),
      -1,
      false
    );
    opacity.value = withRepeat(
      withSequence(
        withTiming(0.7, { duration: 4000, easing: Easing.inOut(Easing.sine) }),
        withTiming(0.3, { duration: 4000, easing: Easing.inOut(Easing.sine) })
      ),
      -1,
      false
    );
  }, []);

  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  const innerRingStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value * 0.85 }],
    opacity: opacity.value * 0.6,
  }));

  return (
    <View style={[styles.container, { width: size + 80, height: size + 80 }]}>
      <Animated.View
        style={[
          styles.ring,
          {
            width: size + 60,
            height: size + 60,
            borderRadius: (size + 60) / 2,
            borderColor: accentColor,
          },
          ringStyle,
        ]}
      />
      <Animated.View
        style={[
          styles.ring,
          {
            width: size + 20,
            height: size + 20,
            borderRadius: (size + 20) / 2,
            borderColor: accentColor,
          },
          innerRingStyle,
        ]}
      />
      <View
        style={[
          styles.core,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: accentColor + "18",
            borderColor: accentColor + "44",
          },
        ]}
      >
        <Text style={[styles.instructionText, { color: accentColor, fontFamily: "Inter_400Regular" }]}>
          {instruction}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
  },
  ring: {
    position: "absolute",
    borderWidth: 1.5,
  },
  core: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  instructionText: {
    fontSize: 13,
    textAlign: "center",
    letterSpacing: 0.5,
  },
});
