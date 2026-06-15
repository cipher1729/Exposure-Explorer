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
      `You are closer now. ${fears[0] ? `The fear of "${fears[0]}" is real. ` : ""}Let it arise without pushing it away.`,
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
}

// 15 cues — every 20 seconds, escalating visceral scenario imagery
const VOICE_CUES: VoiceCue[] = [
  // ── LEVEL 1: APPROACH (t=0-60) ──────────────────────────────────
  {
    elapsed: 2,
    id: "l1-a",
    getText: (sit, fears) =>
      `Close your eyes. Place yourself at ${sit}. ${fears[0] ? `The fear of ${fears[0]} is somewhere in the distance.` : "The fear is somewhere in the distance."} Just observe. Don't run.`,
    pitch: 1.0,
    rate: 0.75,
  },
  {
    elapsed: 22,
    id: "l1-b",
    getText: (sit, fears) =>
      `Picture ${sit} in detail. ${fears[0] ? `Imagine ${fears[0]} beginning to take shape.` : "The feared situation is taking shape."} Your body is already responding. Notice the first wave of discomfort.`,
    pitch: 0.97,
    rate: 0.77,
  },
  {
    elapsed: 42,
    id: "l1-c",
    getText: (_s, fears) =>
      `${fears[0] ? `${fears[0]}.` : "The fear."} Say it to yourself quietly. Notice the tightness — in your chest, your stomach, your throat. Don't move away from it. Keep looking.`,
    pitch: 0.94,
    rate: 0.78,
  },

  // ── LEVEL 2: ACKNOWLEDGE (t=60-120) ─────────────────────────────
  {
    elapsed: 62,
    id: "l2-a",
    getText: (sit, fears) =>
      `You are moving into ${sit}. ${fears[0] ? `${fears[0]}.` : "The fear is here."} Acknowledge it. It is real. You are not imagining it. Let it come.`,
    pitch: 0.91,
    rate: 0.80,
  },
  {
    elapsed: 82,
    id: "l2-b",
    getText: (_s, fears) =>
      `${fears[0] ? `Feel the full reality of ${fears[0]}.` : "Feel the full reality of this fear."} Let the worst-case play out in your mind. What does it look like? What does it feel like? Don't cut the scene short. Stay.`,
    pitch: 0.88,
    rate: 0.82,
  },
  {
    elapsed: 102,
    id: "l2-c",
    getText: (_s, fears, avoid) =>
      `${fears[0] ? `The dread of ${fears[0]} is rising.` : "The dread is rising."} Maybe shame. Maybe panic. ${avoid[0] ? `The urge to ${avoid[0].toLowerCase()} is building.` : "The urge to escape is building."} Feel it without acting on it. This is the work.`,
    pitch: 0.85,
    rate: 0.83,
  },

  // ── LEVEL 3: INHABIT (t=120-180) ────────────────────────────────
  {
    elapsed: 122,
    id: "l3-a",
    getText: (sit, fears) =>
      `You are inside ${sit} now. ${fears[0] ? `${fears[0]}.` : "The feared scenario."} It is unfolding. Don't look away. Your nervous system is lit up — good. That's the fear you're facing.`,
    pitch: 0.82,
    rate: 0.85,
  },
  {
    elapsed: 142,
    id: "l3-b",
    getText: (_s, fears) =>
      `${fears[0] ? `Imagine ${fears[0]} happening. Fully. In detail.` : "Imagine the feared outcome fully, in detail."} The humiliation. The loss. The helplessness. Feel the wave crashing. Do not numb it. Do not distract. Stay in the feeling.`,
    pitch: 0.80,
    rate: 0.85,
  },
  {
    elapsed: 162,
    id: "l3-c",
    getText: (_s, fears, avoid) =>
      `${fears[0] ? `${fears[0]}.` : "This fear."} Every part of you wants to escape. ${avoid[0] ? `You want to ${avoid[0].toLowerCase()}.` : "You want to run."} Don't. This discomfort is survivable. Stay exactly here.`,
    pitch: 0.78,
    rate: 0.85,
  },

  // ── LEVEL 4: CHALLENGE (t=180-240) ──────────────────────────────
  {
    elapsed: 182,
    id: "l4-a",
    getText: (_s, fears) =>
      `${fears[0] ? `${fears[0]}.` : "The peak."} Feel the full weight. Your chest is tight. Your mind is racing. The anxiety is at its highest point. This is it. Stay.`,
    pitch: 0.76,
    rate: 0.87,
  },
  {
    elapsed: 202,
    id: "l4-b",
    getText: (_s, fears) =>
      `${fears[0] ? `Even if ${fears[0]} happened — you would still be here.` : "Even if the worst happened — you would still be here."} You would still breathe. You would still get through the day. The catastrophe your mind promises — you would survive it.`,
    pitch: 0.75,
    rate: 0.85,
  },
  {
    elapsed: 222,
    id: "l4-c",
    getText: (_s, fears) =>
      `${fears[0] ? `${fears[0]}.` : "This feeling."} The wave is massive. And you haven't broken. You are still here. Anxiety always peaks — and it always passes. Hold on.`,
    pitch: 0.74,
    rate: 0.83,
  },

  // ── LEVEL 5: CONFRONT (t=240-300) ───────────────────────────────
  {
    elapsed: 242,
    id: "l5-a",
    getText: (sit, fears, avoid) =>
      `Final minute. Full confrontation. ${fears[0] ? `${fears[0]}.` : "The full fear."} You are in ${sit}. No ${avoid[0] ? avoid[0].toLowerCase() : "escape"}. No distraction. Just you — and the thing you've been avoiding.`,
    pitch: 0.73,
    rate: 0.82,
  },
  {
    elapsed: 262,
    id: "l5-b",
    getText: (_s, fears) =>
      `${fears[0] ? `${fears[0]}.` : "This fear."} Let the full flood happen. Your heart, your gut, your thoughts — all of it. Every second you stay in this, the fear loses its hold. Your brain is learning: this is survivable.`,
    pitch: 0.72,
    rate: 0.80,
  },
  {
    elapsed: 282,
    id: "l5-c",
    getText: (_s, fears) =>
      `${fears[0] ? `${fears[0]}.` : "This fear."} You stayed. You faced it. You didn't run. That changes something permanently. The fear has less power now than it did five minutes ago. Well done.`,
    pitch: 0.85,
    rate: 0.75,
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
  const voiceAnimRef = useRef<any>(null);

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

  // Show a text overlay for a cue
  const showVoiceDisplay = (text: string, duration = 14000) => {
    setVoiceDisplay(text);
    if (voiceAnimRef.current) {
      voiceAnimRef.current.stop();
    }
    voiceOpacity.setValue(0);
    voiceAnimRef.current = Animated.sequence([
      Animated.timing(voiceOpacity, { toValue: 1, duration: 500, useNativeDriver: false }),
      Animated.delay(duration - 1100),
      Animated.timing(voiceOpacity, { toValue: 0, duration: 600, useNativeDriver: false }),
    ]);
    voiceAnimRef.current.start();
  };

  // Voice cue engine — fires on every elapsed tick
  useEffect(() => {
    if (isPaused || sessionDone) return;

    const cue = VOICE_CUES.find((c) => c.elapsed === elapsed);
    if (!cue || spokenRef.current.has(cue.id)) return;
    spokenRef.current.add(cue.id);

    const text = cue.getText(
      setup.situation || "this situation",
      setup.fears,
      setup.avoidances
    );

    showVoiceDisplay(text);

    if (!isMuted) {
      Speech.stop();
      Speech.speak(text, {
        pitch: cue.pitch,
        rate: cue.rate,
        language: "en-US",
      });
    }
  }, [elapsed, isPaused, sessionDone, isMuted]);

  // Stop speech when paused
  useEffect(() => {
    if (isPaused) Speech.stop();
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
      }, 3500);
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

      {/* Voice immersion card */}
      <Animated.View
        style={[
          styles.voiceCard,
          {
            borderColor: level.color + "44",
            backgroundColor: level.color + "12",
            opacity: voiceOpacity,
          },
        ]}
      >
        <View style={styles.voiceCardInner}>
          <Feather
            name={isMuted ? "eye" : "mic"}
            size={12}
            color={level.color + "88"}
            style={{ marginTop: 2 }}
          />
          <Text
            style={[
              styles.voiceText,
              { color: level.color + "DD", fontFamily: "Inter_400Regular" },
            ]}
          >
            {voiceDisplay}
          </Text>
        </View>
      </Animated.View>

      {/* Body */}
      <View style={styles.body}>
        <BreathCircle
          accentColor={level.color}
          instruction={isPaused ? "Paused" : level.breathInstruction}
          size={156}
        />

        <Text style={[styles.timerText, { color: level.color, fontFamily: "Inter_700Bold" }]}>
          {padTime(Math.floor(levelTimeLeft / 60))}:{padTime(levelTimeLeft % 60)}
        </Text>

        <Text style={[styles.prompt, { color: "#B8B0A4", fontFamily: "Inter_400Regular" }]}>
          {prompt}
        </Text>

        {setup.avoidances.length > 0 && (
          <View style={[styles.avoidanceReminder, { borderColor: level.color + "33" }]}>
            <Feather name="shield-off" size={12} color={level.color + "55"} />
            <Text style={[styles.avoidanceText, { color: level.color + "77", fontFamily: "Inter_400Regular" }]}>
              Resist: {setup.avoidances[0]}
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
                  opacity: i === currentLevelIndex ? 1 : i < currentLevelIndex ? 0.55 : 0.2,
                  width: i === currentLevelIndex ? 22 : 8,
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

        <Text style={[styles.totalTime, { color: "#3A3030", fontFamily: "Inter_400Regular" }]}>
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
    fontSize: 17,
    letterSpacing: 1.5,
    textTransform: "uppercase",
  },
  levelNumber: { fontSize: 11, marginTop: 2 },
  voiceCard: {
    marginHorizontal: 20,
    marginBottom: 4,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    minHeight: 52,
  },
  voiceCardInner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  voiceText: {
    fontSize: 13,
    lineHeight: 20,
    flex: 1,
    letterSpacing: 0.1,
  },
  body: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    gap: 22,
  },
  timerText: { fontSize: 54, letterSpacing: -2 },
  prompt: {
    fontSize: 14,
    lineHeight: 22,
    textAlign: "center",
    letterSpacing: 0.2,
  },
  avoidanceReminder: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  avoidanceText: { fontSize: 12 },
  progressSection: {
    paddingHorizontal: 24,
    alignItems: "center",
    gap: 10,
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
  totalTime: { fontSize: 11, letterSpacing: 0.5 },
});
