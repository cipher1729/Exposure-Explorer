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
import { useExposure, type ScenarioLevel } from "@/context/ExposureContext";
import { BreathCircle } from "@/components/BreathCircle";

const LEVEL_DURATION = 60;
const NUM_LEVELS = 5;
const TOTAL_DURATION = LEVEL_DURATION * NUM_LEVELS;

const LEVEL_META = [
  { color: "#E8A87C", bgColor: "#0E0A07", breathInstruction: "Breathe slowly" },
  { color: "#E07B54", bgColor: "#120A06", breathInstruction: "Slow your breath" },
  { color: "#D05830", bgColor: "#140906", breathInstruction: "Breathe through it" },
  { color: "#B84020", bgColor: "#120704", breathInstruction: "Keep breathing" },
  { color: "#A03010", bgColor: "#100604", breathInstruction: "You're doing it" },
];

// Fallback cues if no AI scenarios loaded
const FALLBACK: ScenarioLevel[] = [
  { number: 1, name: "Approach", cue_a: "Place yourself at the edge of this situation. It's beginning. Don't run.", cue_b: "Notice the first wave of dread rising. Let it come.", cue_c: "Your body is responding. Good. Stay with it." },
  { number: 2, name: "Acknowledge", cue_a: "You are moving closer. The feared thing is becoming real.", cue_b: "Feel the full reality of what you fear. Don't cut the scene short.", cue_c: "The dread is rising. Maybe shame. Maybe panic. Stay." },
  { number: 3, name: "Inhabit", cue_a: "You are fully inside the situation now. Don't look away.", cue_b: "Imagine the feared outcome in detail. The loss. The humiliation. Stay.", cue_c: "Every part of you wants to escape. Don't. This is survivable." },
  { number: 4, name: "Challenge", cue_a: "The peak. Your chest is tight. Your mind is racing. Stay.", cue_b: "Even if the worst happened — you would still be here. Still breathing.", cue_c: "The wave is massive. And you haven't broken. Hold on." },
  { number: 5, name: "Confront", cue_a: "Final minute. No escape. No distraction. Just you and the fear.", cue_b: "Let the full flood happen. Every second you stay, the fear loses power.", cue_c: "You stayed. You faced it. You didn't run. That changes something permanently." },
];

function padTime(n: number) {
  return n.toString().padStart(2, "0");
}

export default function SessionScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { setup, scenarios, setAnxietyBefore } = useExposure();

  const activeLevels = scenarios.length === NUM_LEVELS ? scenarios : FALLBACK;

  const [preSession, setPreSession] = useState(true);
  const [preAnxiety, setPreAnxiety] = useState(7);
  const [elapsed, setElapsed] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [sessionDone, setSessionDone] = useState(false);
  const [voiceDisplay, setVoiceDisplay] = useState("");

  const spokenRef = useRef(new Set<string>());
  const prevLevelRef = useRef(-1);
  const bgAnim = useRef(new Animated.Value(0)).current;
  const voiceOpacity = useRef(new Animated.Value(0)).current;
  const voiceAnimRef = useRef<any>(null);

  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? 67 : insets.top;
  const bottomPad = isWeb ? 34 : insets.bottom;

  const currentLevelIndex = Math.min(Math.floor(elapsed / LEVEL_DURATION), NUM_LEVELS - 1);
  const meta = LEVEL_META[currentLevelIndex];
  const level = activeLevels[currentLevelIndex];
  const levelElapsed = elapsed % LEVEL_DURATION;
  const totalProgress = Math.min(elapsed / TOTAL_DURATION, 1);
  const levelTimeLeft = LEVEL_DURATION - levelElapsed;

  // Voice cue schedule: cue_a at +2s, cue_b at +22s, cue_c at +42s within each level
  const voiceSchedule: Array<{ elapsed: number; id: string; text: string }> = [];
  for (let li = 0; li < NUM_LEVELS; li++) {
    const base = li * LEVEL_DURATION;
    const l = activeLevels[li];
    voiceSchedule.push({ elapsed: base + 2, id: `l${li}-a`, text: l.cue_a });
    voiceSchedule.push({ elapsed: base + 22, id: `l${li}-b`, text: l.cue_b });
    voiceSchedule.push({ elapsed: base + 42, id: `l${li}-c`, text: l.cue_c });
  }

  // Background animation on level change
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

  const showVoiceDisplay = (text: string) => {
    setVoiceDisplay(text);
    if (voiceAnimRef.current) voiceAnimRef.current.stop();
    voiceOpacity.setValue(0);
    voiceAnimRef.current = Animated.sequence([
      Animated.timing(voiceOpacity, { toValue: 1, duration: 500, useNativeDriver: false }),
      Animated.delay(15000),
      Animated.timing(voiceOpacity, { toValue: 0, duration: 700, useNativeDriver: false }),
    ]);
    voiceAnimRef.current.start();
  };

  // Fire voice cues
  useEffect(() => {
    if (preSession || isPaused || sessionDone) return;
    const cue = voiceSchedule.find((c) => c.elapsed === elapsed);
    if (!cue || spokenRef.current.has(cue.id)) return;
    spokenRef.current.add(cue.id);

    showVoiceDisplay(cue.text);

    if (!isMuted) {
      const levelFrac = currentLevelIndex / (NUM_LEVELS - 1);
      const pitch = 1.0 - levelFrac * 0.25;
      const rate = 0.78 + levelFrac * 0.06;
      Speech.stop();
      Speech.speak(cue.text, { pitch, rate, language: "en-US" });
    }
  }, [elapsed, isPaused, sessionDone, isMuted]);

  // Stop speech on pause
  useEffect(() => {
    if (isPaused) Speech.stop();
  }, [isPaused]);

  // Main timer
  useEffect(() => {
    if (preSession || isPaused || sessionDone) return;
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
    if (!sessionDone) return;
    const t = setTimeout(() => {
      Speech.stop();
      router.replace("/reflection");
    }, 3500);
    return () => clearTimeout(t);
  }, [sessionDone]);

  useEffect(() => () => { Speech.stop(); }, []);

  const bgColor = bgAnim.interpolate({
    inputRange: [0, 1, 2, 3, 4],
    outputRange: LEVEL_META.map((m) => m.bgColor),
  });

  const handleBeginSession = () => {
    setAnxietyBefore(preAnxiety);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setPreSession(false);
  };

  const handleEndEarly = () => {
    Speech.stop();
    if (Platform.OS === "web") { router.replace("/reflection"); return; }
    Alert.alert("End session?", "Your progress will be saved.", [
      { text: "Keep going", style: "cancel" },
      { text: "End session", style: "destructive", onPress: () => router.replace("/reflection") },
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

  if (preSession) {
    return (
      <View style={[preStyles.root, { backgroundColor: "#0E0A07" }]}>
        <View style={[preStyles.inner, { paddingTop: topPad + 24, paddingBottom: bottomPad + 32 }]}>
          <View style={preStyles.top}>
            <Pressable onPress={() => router.back()} hitSlop={12}>
              <Feather name="arrow-left" size={20} color="#E8A87C66" />
            </Pressable>
          </View>

          <View style={preStyles.content}>
            <View style={[preStyles.iconWrap, { borderColor: "#E8A87C33" }]}>
              <Feather name="activity" size={28} color="#E8A87C" />
            </View>
            <Text style={[preStyles.heading, { color: "#E8A87C", fontFamily: "Inter_700Bold" }]}>
              Before we begin
            </Text>
            <Text style={[preStyles.sub, { color: "#E8A87C88", fontFamily: "Inter_400Regular" }]}>
              Rate your anxiety right now, in this moment
            </Text>

            <View style={preStyles.scoreDisplay}>
              <Text style={[preStyles.scoreNum, { color: "#E8A87C", fontFamily: "Inter_700Bold" }]}>
                {preAnxiety}
              </Text>
              <Text style={[preStyles.scoreLabel, { color: "#E8A87C66", fontFamily: "Inter_400Regular" }]}>
                {preAnxiety <= 2 ? "minimal" : preAnxiety <= 4 ? "mild" : preAnxiety <= 6 ? "moderate" : preAnxiety <= 8 ? "high" : "extreme"}
              </Text>
            </View>

            <View style={preStyles.sliderRow}>
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                <Pressable
                  key={n}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setPreAnxiety(n);
                  }}
                  style={[
                    preStyles.dot,
                    {
                      backgroundColor: n <= preAnxiety ? "#E8A87C" : "#2A2420",
                      borderColor: n === preAnxiety ? "#E8A87C" : "#3A3020",
                      width: n === preAnxiety ? 38 : 26,
                      height: n === preAnxiety ? 38 : 26,
                      borderRadius: n === preAnxiety ? 19 : 13,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: n <= preAnxiety ? "#0E0A07" : "#6A5A4A",
                      fontFamily: "Inter_600SemiBold",
                      fontSize: n === preAnxiety ? 14 : 11,
                    }}
                  >
                    {n}
                  </Text>
                </Pressable>
              ))}
            </View>

            <View style={preStyles.sliderLabels}>
              <Text style={[preStyles.sliderLabel, { color: "#E8A87C44", fontFamily: "Inter_400Regular" }]}>None</Text>
              <Text style={[preStyles.sliderLabel, { color: "#E8A87C44", fontFamily: "Inter_400Regular" }]}>Extreme</Text>
            </View>
          </View>

          <Pressable
            onPress={handleBeginSession}
            style={({ pressed }) => [
              preStyles.beginBtn,
              { backgroundColor: "#E8A87C", opacity: pressed ? 0.85 : 1 },
            ]}
          >
            <Feather name="play" size={18} color="#0E0A07" />
            <Text style={[preStyles.beginBtnText, { color: "#0E0A07", fontFamily: "Inter_700Bold" }]}>
              Begin Session
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <Animated.View style={[styles.root, { backgroundColor: bgColor as any }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 8 }]}>
        <Pressable onPress={handleEndEarly} hitSlop={12}>
          <Feather name="x" size={22} color={meta.color + "AA"} />
        </Pressable>
        <View style={styles.headerCenter}>
          <Text style={[styles.levelName, { color: meta.color, fontFamily: "Inter_700Bold" }]}>
            {level.name}
          </Text>
          <Text style={[styles.levelNum, { color: meta.color + "77", fontFamily: "Inter_400Regular" }]}>
            Level {currentLevelIndex + 1} of {NUM_LEVELS}
          </Text>
        </View>
        <View style={styles.headerRight}>
          <Pressable onPress={toggleMute} hitSlop={12}>
            <Feather name={isMuted ? "volume-x" : "volume-2"} size={20} color={meta.color + "AA"} />
          </Pressable>
          <Pressable onPress={togglePause} hitSlop={12}>
            <Feather name={isPaused ? "play" : "pause"} size={20} color={meta.color + "AA"} />
          </Pressable>
        </View>
      </View>

      {/* Voice immersion card */}
      <Animated.View
        style={[
          styles.voiceCard,
          {
            borderColor: meta.color + "44",
            backgroundColor: meta.color + "12",
            opacity: voiceOpacity,
          },
        ]}
      >
        <Feather
          name={isMuted ? "eye" : "mic"}
          size={12}
          color={meta.color + "88"}
          style={{ marginTop: 3 }}
        />
        <Text style={[styles.voiceText, { color: meta.color + "EE", fontFamily: "Inter_400Regular" }]}>
          {voiceDisplay}
        </Text>
      </Animated.View>

      {/* Body */}
      <View style={styles.body}>
        <BreathCircle
          accentColor={meta.color}
          instruction={isPaused ? "Paused" : meta.breathInstruction}
          size={152}
        />

        <Text style={[styles.timer, { color: meta.color, fontFamily: "Inter_700Bold" }]}>
          {padTime(Math.floor(levelTimeLeft / 60))}:{padTime(levelTimeLeft % 60)}
        </Text>

        {setup.avoidances.length > 0 && (
          <View style={[styles.avoidancePill, { borderColor: meta.color + "33" }]}>
            <Feather name="shield-off" size={12} color={meta.color + "55"} />
            <Text style={[styles.avoidanceText, { color: meta.color + "77", fontFamily: "Inter_400Regular" }]}>
              Resist: {setup.avoidances[0]}
            </Text>
          </View>
        )}
      </View>

      {/* Progress */}
      <View style={[styles.progressSection, { paddingBottom: bottomPad + 20 }]}>
        <View style={styles.levelDots}>
          {LEVEL_META.map((m, i) => (
            <View
              key={i}
              style={[
                styles.levelDot,
                {
                  backgroundColor: i <= currentLevelIndex ? m.color : "#2A2420",
                  opacity: i === currentLevelIndex ? 1 : i < currentLevelIndex ? 0.5 : 0.2,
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
              { backgroundColor: meta.color, width: `${totalProgress * 100}%` as any },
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

const preStyles = StyleSheet.create({
  root: { flex: 1 },
  inner: { flex: 1, paddingHorizontal: 24 },
  top: { marginBottom: 8 },
  content: { flex: 1, alignItems: "center", justifyContent: "center", gap: 16 },
  iconWrap: {
    width: 64,
    height: 64,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  heading: { fontSize: 26, letterSpacing: -0.5 },
  sub: { fontSize: 14, textAlign: "center", lineHeight: 22, marginBottom: 8 },
  scoreDisplay: { alignItems: "center", marginBottom: 4 },
  scoreNum: { fontSize: 64, lineHeight: 72 },
  scoreLabel: { fontSize: 13, letterSpacing: 1, textTransform: "uppercase" },
  sliderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
  },
  dot: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
  },
  sliderLabels: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: "100%",
    marginTop: -4,
  },
  sliderLabel: { fontSize: 11 },
  beginBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 18,
    borderRadius: 18,
    marginTop: 8,
  },
  beginBtnText: { fontSize: 17 },
});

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
  headerRight: { flexDirection: "row", gap: 16 },
  levelName: { fontSize: 17, letterSpacing: 1.5, textTransform: "uppercase" },
  levelNum: { fontSize: 11, marginTop: 2 },
  voiceCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    marginHorizontal: 20,
    marginBottom: 4,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    minHeight: 52,
  },
  voiceText: { fontSize: 13, lineHeight: 20, flex: 1, letterSpacing: 0.1 },
  body: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    gap: 22,
  },
  timer: { fontSize: 56, letterSpacing: -2 },
  avoidancePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  avoidanceText: { fontSize: 12 },
  progressSection: { paddingHorizontal: 24, alignItems: "center", gap: 10 },
  levelDots: { flexDirection: "row", alignItems: "center", gap: 6 },
  levelDot: { height: 8, borderRadius: 4 },
  progressTrack: { width: "100%", height: 3, borderRadius: 2, overflow: "hidden" },
  progressFill: { height: "100%", borderRadius: 2 },
  totalTime: { fontSize: 11, letterSpacing: 0.5 },
});
