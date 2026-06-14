import React, { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";

const BREATH_EASING = Easing.inOut(Easing.sin);

interface BreathCircleProps {
  accentColor: string;
  instruction: string;
  size?: number;
}

export function BreathCircle({ accentColor, instruction, size = 160 }: BreathCircleProps) {
  const scale = useRef(new Animated.Value(1)).current;
  const opacity = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    const scaleAnim = Animated.loop(
      Animated.sequence([
        Animated.timing(scale, {
          toValue: 1.25,
          duration: 4000,
          easing: BREATH_EASING,
          useNativeDriver: false,
        }),
        Animated.timing(scale, {
          toValue: 1,
          duration: 4000,
          easing: BREATH_EASING,
          useNativeDriver: false,
        }),
      ])
    );
    const opacityAnim = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.7,
          duration: 4000,
          easing: BREATH_EASING,
          useNativeDriver: false,
        }),
        Animated.timing(opacity, {
          toValue: 0.3,
          duration: 4000,
          easing: BREATH_EASING,
          useNativeDriver: false,
        }),
      ])
    );
    scaleAnim.start();
    opacityAnim.start();
    return () => {
      scaleAnim.stop();
      opacityAnim.stop();
    };
  }, []);

  const innerScale = scale.interpolate({
    inputRange: [1, 1.25],
    outputRange: [1, 1.06],
  });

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
            transform: [{ scale }],
            opacity,
          },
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
            transform: [{ scale: innerScale }],
            opacity: Animated.multiply(opacity, 0.6) as any,
          },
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
        <Text style={[styles.instructionText, { color: accentColor }]}>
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
    fontFamily: "Inter_400Regular",
  },
});
