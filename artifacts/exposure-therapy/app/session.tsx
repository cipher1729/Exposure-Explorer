"use no memo";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, {
  Easing,
  interpolateColor,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useExposure } from "@/context/ExposureContext";
import { BreathCircle } from "@/components/BreathCircle";

const LEVEL_DURATION = 60;
const NUM_LEVELS = 5;
const TOTAL_DURATION = LEVEL_DURATION * NUM_LEVELS;

interface Level {
  number: number;
  name: string;
  color: string;
  breathInstruction: string;
  getPrompt: (situation: string, fears: string[], avoidances: string[]) => string;
}

const LEVELS: Level[] = [
  {
    number: 1,
    name: "Approach",
    color: "#E8A87C",
    breathInstruction: "Breathe slowly",
    getPrompt: (sit) =>
      `Picture yourself approaching ${sit}. You're not there yet — just observing from a distance. Notice any tension without judging it.`,
  },
  {
    number: 2,
    name: "Acknowledge",
    color: "#E07B54",
    breathInstruction: "Slow your breath",
    getPrompt: (sit, fears) =>
      `You are closer now. ${fears[0] ? `Notice the fear: "${fears[0]}." ` : ""}Let the feeling arise without pushing it away. It cannot hurt you.`,
  },
  {
    number: 3,
    name: "Inhabit",
    color: "#D05830",
    breathInstruction: "Breathe through it",
    getPrompt: (sit, fears, avoid) =>
      `You are in ${sit} now. ${avoid[0] ? `The urge to ${avoid[0].toLowerCase()} is strong. ` : ""}Stay. You don't have to act on it.`,
  },
  {
    number: 4,
    name: "Challenge",
    color: "#B84020",
    breathInstruction: "Keep breathing",
    getPrompt: (sit, fears, avoid) =>
      `${fears[0] ? `Even if "${fears[0]}" happened — you could handle it. ` : ""}Anxiety always peaks and passes. You are safe right now.`,
  },
  {
    number: 5,
    name: "Confront",
    color: "#A03010",
    breathInstruction: "You're doing it",
    getPrompt: (sit, fears, avoid) =>
      `This is the full feeling. ${avoid[0] ? `No "${avoid[0].toLowerCase()}." ` : ""}No escape. Just you and the fear — and proof that you can handle it.`,
  },
];

function padTime(n: number) {
  return n.toString().padStart(2, "0");
}

export default function SessionScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { setup, saveSession } = useExposure();

  const [elapsed, setElapsed] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [sessionDone, setSessionDone] = useState(false);
  const [anxietyBefore] = useState(5);

  const prevLevel = useRef(-1);
  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? 67 : insets.top;
  const bottomPad = isWeb ? 34 : insets.bottom;

  const currentLevelIndex = Math.min(
    Math.floor(elapsed / LEVEL_DURATION),
    NUM_LEVELS - 1
  );
  const level = LEVELS[currentLevelIndex];
  const levelElapsed = elapsed % LEVEL_DURATION;
  const levelProgress = levelElapsed / LEVEL_DURATION;
  const totalProgress = Math.min(elapsed / TOTAL_DURATION, 1);

  const bgProgress = useSharedValue(0);

  useEffect(() => {
    bgProgress.value = withTiming(currentLevelIndex / (NUM_LEVELS - 1), {
      duration: 2000,
    });
  }, [currentLevelIndex]);

  useEffect(() => {
    if (prevLevel.current !== currentLevelIndex && currentLevelIndex > 0) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    prevLevel.current = currentLevelIndex;
  }, [currentLevelIndex]);

  useEffect(() => {
    if (isPaused || sessionDone) return;
    const timer = setInterval(() => {
      setElapsed((prev) => {
        if (prev + 1 >= TOTAL_DURATION) {
          setSessionDone(true);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          return TOTAL_DURATION;
        }
        return prev + 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isPaused, sessionDone]);

  useEffect(() => {
    if (sessionDone) {
      const timeout = setTimeout(() => {
        router.replace("/reflection");
      }, 1500);
      return () => clearTimeout(timeout);
    }
  }, [sessionDone]);

  const bgStyle = useAnimatedStyle(() => {
    const bg = interpolateColor(
      bgProgress.value,
      [0, 0.5, 1],
      [colors.background, "#1A0C08", "#120604"]
    );
    return { backgroundColor: bg };
  });

  const handleEndEarly = () => {
    if (Platform.OS === "web") {
      setIsPaused(true);
      router.replace("/reflection");
      return;
    }
    Alert.alert(
      "End session?",
      "Your progress will be saved.",
      [
        { text: "Keep going", style: "cancel", onPress: () => {} },
        {
          text: "End session",
          style: "destructive",
          onPress: () => router.replace("/reflection"),
        },
      ]
    );
  };

  const levelTimeLeft = LEVEL_DURATION - levelElapsed;
  const prompt = level.getPrompt(
    setup.situation || "this situation",
    setup.fears,
    setup.avoidances
  );

  return (
    <Animated.View style={[styles.root, bgStyle]}>
      <View
        style={[
          styles.header,
          { paddingTop: topPad + 8 },
        ]}
      >
        <Pressable onPress={handleEndEarly} hitSlop={12}>
          <Feather name="x" size={22} color={level.color + "AA"} />
        </Pressable>
        <View style={styles.headerCenter}>
          <Text style={[styles.levelName, { color: level.color, fontFamily: "Inter_700Bold" }]}>
            {level.name}
          </Text>
          <Text style={[styles.levelNumber, { color: level.color + "88", fontFamily: "Inter_400Regular" }]}>
            Level {level.number} of {NUM_LEVELS}
          </Text>
        </View>
        <Pressable
          onPress={() => setIsPaused((p) => !p)}
          hitSlop={12}
        >
          <Feather
            name={isPaused ? "play" : "pause"}
            size={22}
            color={level.color + "AA"}
          />
        </Pressable>
      </View>

      <View style={styles.body}>
        <BreathCircle
          accentColor={level.color}
          instruction={level.breathInstruction}
          size={160}
        />

        <View style={styles.timerRow}>
          <Text style={[styles.timerText, { color: level.color, fontFamily: "Inter_700Bold" }]}>
            {padTime(Math.floor(levelTimeLeft / 60))}:{padTime(levelTimeLeft % 60)}
          </Text>
        </View>

        <Text style={[styles.prompt, { color: "#C8C0B4", fontFamily: "Inter_400Regular" }]}>
          {prompt}
        </Text>

        {setup.avoidances.length > 0 && (
          <View style={[styles.avoidanceReminder, { borderColor: level.color + "33" }]}>
            <Feather name="shield-off" size={13} color={level.color + "88"} />
            <Text style={[styles.avoidanceText, { color: level.color + "88", fontFamily: "Inter_400Regular" }]}>
              Don't: {setup.avoidances[0]}
            </Text>
          </View>
        )}
      </View>

      <View style={[styles.progressSection, { paddingBottom: bottomPad + 20 }]}>
        <View style={styles.levelDots}>
          {LEVELS.map((l, i) => (
            <View
              key={i}
              style={[
                styles.levelDot,
                {
                  backgroundColor:
                    i < currentLevelIndex
                      ? l.color
                      : i === currentLevelIndex
                      ? l.color
                      : "#2A2420",
                  opacity: i === currentLevelIndex ? 1 : i < currentLevelIndex ? 0.6 : 0.25,
                  width: i === currentLevelIndex ? 24 : 8,
                },
              ]}
            />
          ))}
        </View>

        <View style={[styles.progressTrack, { backgroundColor: "#2A2420" }]}>
          <Animated.View
            style={[
              styles.progressFill,
              {
                backgroundColor: level.color,
                width: `${totalProgress * 100}%` as any,
              },
            ]}
          />
        </View>

        <Text style={[styles.totalTime, { color: "#4A4040", fontFamily: "Inter_400Regular" }]}>
          {padTime(Math.floor(elapsed / 60))}:{padTime(elapsed % 60)} / 5:00
        </Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 24,
    paddingBottom: 8,
  },
  headerCenter: {
    alignItems: "center",
  },
  levelName: {
    fontSize: 18,
    letterSpacing: 1.5,
    textTransform: "uppercase",
  },
  levelNumber: {
    fontSize: 12,
    marginTop: 2,
  },
  body: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    gap: 28,
  },
  timerRow: {
    alignItems: "center",
  },
  timerText: {
    fontSize: 56,
    letterSpacing: -2,
  },
  prompt: {
    fontSize: 16,
    lineHeight: 26,
    textAlign: "center",
    letterSpacing: 0.2,
  },
  avoidanceReminder: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
  },
  avoidanceText: {
    fontSize: 13,
  },
  progressSection: {
    paddingHorizontal: 24,
    alignItems: "center",
    gap: 12,
  },
  levelDots: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  levelDot: {
    height: 8,
    borderRadius: 4,
  },
  progressTrack: {
    width: "100%",
    height: 3,
    borderRadius: 2,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 2,
  },
  totalTime: {
    fontSize: 12,
    letterSpacing: 0.5,
  },
});
