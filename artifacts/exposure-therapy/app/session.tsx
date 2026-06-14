import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import * as Speech from "expo-speech";
import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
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
  bgColor: string;
  breathInstruction: string;
  getPrompt: (situation: string, fears: string[], avoidances: string[]) => string;
}

const LEVELS: Level[] = [
  {
    number: 1,
    name: "Approach",
    color: "#E8A87C",
    bgColor: "#0E0A07",
    breathInstruction: "Breathe slowly",
    getPrompt: (sit) =>
      `Picture yourself approaching ${sit}. You're not there yet — just observing from a distance. Notice any tension without judging it.`,
  },
  {
    number: 2,
    name: "Acknowledge",
    color: "#E07B54",
    bgColor: "#120A06",
    breathInstruction: "Slow your breath",
    getPrompt: (sit, fears) =>
      `You are closer now. ${fears[0] ? `Notice the fear: "${fears[0]}." ` : ""}Let the feeling arise without pushing it away.`,
  },
  {
    number: 3,
    name: "Inhabit",
    color: "#D05830",
    bgColor: "#140906",
    breathInstruction: "Breathe through it",
    getPrompt: (sit, _f, avoid) =>
      `You are in ${sit} now. ${avoid[0] ? `The urge to ${avoid[0].toLowerCase()} is strong. ` : ""}Stay. Don't act on it.`,
  },
  {
    number: 4,
    name: "Challenge",
    color: "#B84020",
    bgColor: "#120704",
    breathInstruction: "Keep breathing",
    getPrompt: (_s, fears) =>
      `${fears[0] ? `Even if "${fears[0]}" happened — you could handle it. ` : ""}Anxiety always peaks and passes. Stay present.`,
  },
  {
    number: 5,
    name: "Confront",
    color: "#A03010",
    bgColor: "#100604",
    breathInstruction: "You're doing it",
    getPrompt: (_s, _f, avoid) =>
      `This is the full feeling. ${avoid[0] ? `No "${avoid[0].toLowerCase()}." ` : ""}No escape. Just you and the fear — proving you can handle it.`,
  },
];

interface VoiceCue {
  elapsed: number;
  id: string;
  getText: (situation: string, fears: string[], avoidances: string[]) => string;
  pitch: number;
  rate: number;
  displayText?: (situation: string, fears: string[], avoidances: string[]) => string;
}

const VOICE_CUES: VoiceCue[] = [
  // Session open — name the situation and primary fear
  {
    elapsed: 1,
    id: "intro",
    getText: (sit, fears) =>
      `Beginning your session. Your situation: ${sit}. ${fears[0] ? `Your fear: ${fears[0]}.` : ""} Close your eyes. Let's go in.`,
    pitch: 0.95,
    rate: 0.78,
    displayText: (sit, fears) =>
      fears[0] ? `Your fear: "${fears[0]}"` : `Facing: ${sit}`,
  },
  // Level 1 mid — gentle observation
  {
    elapsed: 32,
    id: "l1-mid",
    getText: (_s, fears) =>
      `${fears[0] ? `Notice ${fears[0]}.` : "Notice the tension."} It's just a signal. It cannot harm you.`,
    pitch: 0.95,
    rate: 0.8,
    displayText: (_s, fears) =>
      fears[0] ? `Notice: "${fears[0]}" — it cannot harm you` : "Notice the tension — it cannot harm you",
  },
  // Level 2 start — acknowledge the fear directly
  {
    elapsed: 62,
    id: "l2-start",
    getText: (_s, fears) =>
      `Level two. ${fears[0] ? `${fears[0]}.` : "The fear is here."} Look at it. Let it come. Don't push it away.`,
    pitch: 0.9,
    rate: 0.82,
    displayText: (_s, fears) =>
      fears[0] ? `Look at it: "${fears[0]}"` : "Look at the fear directly",
  },
  // Level 2 mid — direct confrontation
  {
    elapsed: 92,
    id: "l2-mid",
    getText: (_s, fears) =>
      `${fears[0] ? `${fears[0]}.` : "The fear."} Look directly at it. Keep breathing.`,
    pitch: 0.88,
    rate: 0.85,
    displayText: (_s, fears) =>
      fears[0] ? `Keep looking: "${fears[0]}"` : "Keep looking at the fear",
  },
  // Level 3 start — inhabit, name avoidance
  {
    elapsed: 122,
    id: "l3-start",
    getText: (sit, fears, avoid) =>
      `Level three. You are in ${sit}. ${fears[0] ? `${fears[0]}. ` : ""}${avoid[0] ? `The urge to ${avoid[0].toLowerCase()} is strong. Don't do it.` : "Stay. Don't escape."}`,
    pitch: 0.85,
    rate: 0.85,
    displayText: (sit, fears, avoid) =>
      avoid[0] ? `Resist: "${avoid[0]}"` : fears[0] ? `Stay with: "${fears[0]}"` : `Stay in ${sit}`,
  },
  // Level 3 mid — reinforce staying
  {
    elapsed: 152,
    id: "l3-mid",
    getText: (_s, _f, avoid) =>
      `${avoid[0] ? `Don't ${avoid[0].toLowerCase()}.` : "Don't leave."} You're still safe. The wave is rising. Let it.`,
    pitch: 0.83,
    rate: 0.87,
    displayText: (_s, _f, avoid) =>
      avoid[0] ? `Don't: "${avoid[0]}"` : "Stay — don't escape",
  },
  // Level 4 start — challenge the belief
  {
    elapsed: 182,
    id: "l4-start",
    getText: (_s, fears) =>
      `Level four. ${fears[0] ? `Even if ${fears[0]} happened — you would survive it.` : "Even the worst outcome — you would survive."} The anxiety is peaking. Good. Let it rise.`,
    pitch: 0.8,
    rate: 0.88,
    displayText: (_s, fears) =>
      fears[0] ? `Even if "${fears[0]}" — you'd survive` : "You can survive this feeling",
  },
  // Level 4 mid — peak moment
  {
    elapsed: 212,
    id: "l4-mid",
    getText: (_s, fears) =>
      `${fears[0] ? `${fears[0]}.` : "This feeling."} Peak. You're still here. Still breathing. Still safe.`,
    pitch: 0.78,
    rate: 0.88,
    displayText: (_s, fears) =>
      fears[0] ? `"${fears[0]}" — and you're still here` : "The peak — and you're still safe",
  },
  // Level 5 start — full confrontation
  {
    elapsed: 242,
    id: "l5-start",
    getText: (_s, fears, avoid) =>
      `Level five. Final level. ${fears[0] ? `${fears[0]}.` : "Full exposure."} No ${avoid[0] ? avoid[0].toLowerCase() : "escape"}. No distraction. Just you and the fear. You are facing it.`,
    pitch: 0.75,
    rate: 0.85,
    displayText: (_s, fears) =>
      fears[0] ? `Full confrontation: "${fears[0]}"` : "Full confrontation",
  },
  // Level 5 mid — power shift
  {
    elapsed: 272,
    id: "l5-mid",
    getText: (_s, fears) =>
      `${fears[0] ? `${fears[0]}.` : "This fear."} You are facing it and you are still here. Every second you stay, the fear loses power. Stay to the end.`,
    pitch: 0.73,
    rate: 0.82,
    displayText: (_s, fears) =>
      fears[0] ? `"${fears[0]}" is losing its power` : "The fear is losing its power",
  },
  // Session complete
  {
    elapsed: 298,
    id: "complete",
    getText: (_s, fears) =>
      `Session complete. ${fears[0] ? `You faced ${fears[0]}.` : "You faced your fear."} That took courage. The more you face it, the less power it holds over you.`,
    pitch: 1.0,
    rate: 0.78,
    displayText: (_s, fears) =>
      fears[0] ? `You faced "${fears[0]}"` : "You faced your fear",
  },
];

function padTime(n: number) {
  return n.toString().padStart(2, "0");
}

export default function SessionScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { setup } = useExposure();

  const [elapsed, setElapsed] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [sessionDone, setSessionDone] = useState(false);
  const [voiceDisplay, setVoiceDisplay] = useState<string>("");

  const spokenRef = useRef(new Set<string>());
  const prevLevelRef = useRef(-1);
  const bgAnim = useRef(new Animated.Value(0)).current;
  const voiceOpacity = useRef(new Animated.Value(0)).current;

  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? 67 : insets.top;
  const bottomPad = isWeb ? 34 : insets.bottom;

  const currentLevelIndex = Math.min(
    Math.floor(elapsed / LEVEL_DURATION),
    NUM_LEVELS - 1
  );
  const level = LEVELS[currentLevelIndex];
  const levelElapsed = elapsed % LEVEL_DURATION;
  const totalProgress = Math.min(elapsed / TOTAL_DURATION, 1);
  const levelTimeLeft = LEVEL_DURATION - levelElapsed;

  // Background color animation per level
  useEffect(() => {
    Animated.timing(bgAnim, {
      toValue: currentLevelIndex,
      duration: 2000,
      useNativeDriver: false,
    }).start();
  }, [currentLevelIndex]);

  // Haptic on level transition
  useEffect(() => {
    if (prevLevelRef.current !== currentLevelIndex && currentLevelIndex > 0) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    prevLevelRef.current = currentLevelIndex;
  }, [currentLevelIndex]);

  // Voice cue engine
  useEffect(() => {
    if (isPaused || sessionDone) return;

    const cue = VOICE_CUES.find((c) => c.elapsed === elapsed);
    if (!cue || spokenRef.current.has(cue.id)) return;
    if (isMuted) {
      // Still update the visual display even when muted
      const display = cue.displayText
        ? cue.displayText(setup.situation, setup.fears, setup.avoidances)
        : cue.getText(setup.situation, setup.fears, setup.avoidances);
      setVoiceDisplay(display);
      voiceOpacity.setValue(0);
      Animated.sequence([
        Animated.timing(voiceOpacity, { toValue: 1, duration: 400, useNativeDriver: false }),
        Animated.delay(4000),
        Animated.timing(voiceOpacity, { toValue: 0, duration: 600, useNativeDriver: false }),
      ]).start();
      spokenRef.current.add(cue.id);
      return;
    }

    spokenRef.current.add(cue.id);
    const text = cue.getText(setup.situation, setup.fears, setup.avoidances);
    const display = cue.displayText
      ? cue.displayText(setup.situation, setup.fears, setup.avoidances)
      : text;

    setVoiceDisplay(display);
    voiceOpacity.setValue(0);
    Animated.sequence([
      Animated.timing(voiceOpacity, { toValue: 1, duration: 400, useNativeDriver: false }),
      Animated.delay(5000),
      Animated.timing(voiceOpacity, { toValue: 0, duration: 600, useNativeDriver: false }),
    ]).start();

    Speech.speak(text, {
      pitch: cue.pitch,
      rate: cue.rate,
      language: "en-US",
    });
  }, [elapsed, isPaused, sessionDone, isMuted]);

  // Pause/resume speech
  useEffect(() => {
    if (isPaused) {
      Speech.stop();
    }
  }, [isPaused]);

  // Main timer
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

  // Auto-navigate after complete
  useEffect(() => {
    if (sessionDone) {
      const timeout = setTimeout(() => {
        Speech.stop();
        router.replace("/reflection");
      }, 3000);
      return () => clearTimeout(timeout);
    }
  }, [sessionDone]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      Speech.stop();
    };
  }, []);

  const bgColor = bgAnim.interpolate({
    inputRange: [0, 1, 2, 3, 4],
    outputRange: LEVELS.map((l) => l.bgColor),
  });

  const handleEndEarly = () => {
    Speech.stop();
    if (Platform.OS === "web") {
      router.replace("/reflection");
      return;
    }
    Alert.alert("End session?", "Your progress will be saved.", [
      { text: "Keep going", style: "cancel" },
      {
        text: "End session",
        style: "destructive",
        onPress: () => router.replace("/reflection"),
      },
    ]);
  };

  const toggleMute = () => {
    if (!isMuted) Speech.stop();
    setIsMuted((m) => !m);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const togglePause = () => {
    setIsPaused((p) => !p);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const prompt = level.getPrompt(
    setup.situation || "this situation",
    setup.fears,
    setup.avoidances
  );

  return (
    <Animated.View style={[styles.root, { backgroundColor: bgColor as any }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 8 }]}>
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
        <View style={styles.headerRight}>
          <Pressable onPress={toggleMute} hitSlop={12} style={styles.headerIcon}>
            <Feather
              name={isMuted ? "volume-x" : "volume-2"}
              size={20}
              color={level.color + "AA"}
            />
          </Pressable>
          <Pressable onPress={togglePause} hitSlop={12} style={styles.headerIcon}>
            <Feather
              name={isPaused ? "play" : "pause"}
              size={20}
              color={level.color + "AA"}
            />
          </Pressable>
        </View>
      </View>

      {/* Voice display card */}
      <Animated.View
        style={[
          styles.voiceCard,
          {
            borderColor: level.color + "33",
            backgroundColor: level.color + "0D",
            opacity: voiceOpacity,
          },
        ]}
      >
        <Feather name="mic" size={13} color={level.color + "99"} style={{ marginRight: 8 }} />
        <Text
          style={[
            styles.voiceText,
            { color: level.color + "CC", fontFamily: "Inter_500Medium" },
          ]}
          numberOfLines={2}
        >
          {voiceDisplay}
        </Text>
      </Animated.View>

      {/* Body */}
      <View style={styles.body}>
        <BreathCircle
          accentColor={level.color}
          instruction={isPaused ? "Paused" : level.breathInstruction}
          size={160}
        />

        <Text style={[styles.timerText, { color: level.color, fontFamily: "Inter_700Bold" }]}>
          {padTime(Math.floor(levelTimeLeft / 60))}:{padTime(levelTimeLeft % 60)}
        </Text>

        <Text style={[styles.prompt, { color: "#C8C0B4", fontFamily: "Inter_400Regular" }]}>
          {prompt}
        </Text>

        {setup.avoidances.length > 0 && (
          <View style={[styles.avoidanceReminder, { borderColor: level.color + "33" }]}>
            <Feather name="shield-off" size={13} color={level.color + "66"} />
            <Text style={[styles.avoidanceText, { color: level.color + "88", fontFamily: "Inter_400Regular" }]}>
              Don't: {setup.avoidances[0]}
            </Text>
          </View>
        )}
      </View>

      {/* Progress */}
      <View style={[styles.progressSection, { paddingBottom: bottomPad + 20 }]}>
        <View style={styles.levelDots}>
          {LEVELS.map((l, i) => (
            <View
              key={i}
              style={[
                styles.levelDot,
                {
                  backgroundColor: i <= currentLevelIndex ? l.color : "#2A2420",
                  opacity: i === currentLevelIndex ? 1 : i < currentLevelIndex ? 0.6 : 0.25,
                  width: i === currentLevelIndex ? 24 : 8,
                },
              ]}
            />
          ))}
        </View>

        <View style={[styles.progressTrack, { backgroundColor: "#2A2420" }]}>
          <View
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
  root: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 24,
    paddingBottom: 8,
  },
  headerCenter: { alignItems: "center" },
  headerRight: { flexDirection: "row", gap: 16, alignItems: "center" },
  headerIcon: {},
  levelName: {
    fontSize: 18,
    letterSpacing: 1.5,
    textTransform: "uppercase",
  },
  levelNumber: { fontSize: 12, marginTop: 2 },
  voiceCard: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 24,
    marginBottom: 4,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    minHeight: 42,
  },
  voiceText: {
    fontSize: 13,
    lineHeight: 18,
    flex: 1,
  },
  body: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    gap: 24,
  },
  timerText: { fontSize: 56, letterSpacing: -2 },
  prompt: {
    fontSize: 15,
    lineHeight: 24,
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
  avoidanceText: { fontSize: 13 },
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
  levelDot: { height: 8, borderRadius: 4 },
  progressTrack: {
    width: "100%",
    height: 3,
    borderRadius: 2,
    overflow: "hidden",
  },
  progressFill: { height: "100%", borderRadius: 2 },
  totalTime: { fontSize: 12, letterSpacing: 0.5 },
});
