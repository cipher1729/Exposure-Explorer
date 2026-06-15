import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useExposure, type ScenarioLevel } from "@/context/ExposureContext";

const API_BASE = process.env.EXPO_PUBLIC_DOMAIN
  ? `https://${process.env.EXPO_PUBLIC_DOMAIN}/api`
  : "http://localhost:8080/api";

const BG = "#060A14";
const ACCENT = "#7BA3C8";
const LEVEL_COLORS = ["#7BA3C8", "#6B7FBA", "#7060AA", "#8055A0", "#9840A0"];

export default function FeelScriptScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { emotionName, setScenarios } = useExposure();

  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? 67 : insets.top;
  const bottomPad = isWeb ? 34 : insets.bottom;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [levels, setLevels] = useState<ScenarioLevel[]>([]);
  const [expandedLevel, setExpandedLevel] = useState<number | null>(0);
  const [editing, setEditing] = useState<{ level: number; cue: "cue_a" | "cue_b" | "cue_c" } | null>(null);

  useEffect(() => {
    generate();
  }, []);

  const generate = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/generate-emotion-session`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ emotion: emotionName }),
      });
      const text = await res.text();
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      const data = JSON.parse(text);
      if (!data.levels || !Array.isArray(data.levels)) throw new Error("Invalid response");
      setLevels(data.levels);
      setExpandedLevel(0);
    } catch (e: any) {
      setError(e.message ?? "Failed to generate session");
    } finally {
      setLoading(false);
    }
  };

  const updateCue = (levelIdx: number, cue: "cue_a" | "cue_b" | "cue_c", value: string) => {
    setLevels((prev) =>
      prev.map((l, i) => (i === levelIdx ? { ...l, [cue]: value } : l))
    );
  };

  const handleBegin = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    setScenarios(levels);
    router.replace("/session");
  };

  if (loading) {
    return (
      <View style={[styles.centered, { backgroundColor: BG }]}>
        <ActivityIndicator size="large" color={ACCENT} />
        <Text style={[styles.loadingTitle, { color: "#D0E4F4", fontFamily: "Inter_600SemiBold" }]}>
          Writing your guide
        </Text>
        <Text style={[styles.loadingSubtitle, { color: ACCENT + "66", fontFamily: "Inter_400Regular" }]}>
          Crafting 5 phases of immersion{"\n"}for {emotionName || "this emotion"}…
        </Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.centered, { backgroundColor: BG }]}>
        <Feather name="alert-circle" size={40} color="#D94040" />
        <Text style={[styles.errorText, { fontFamily: "Inter_500Medium" }]}>{error}</Text>
        <Pressable onPress={generate} style={[styles.retryBtn, { backgroundColor: ACCENT }]}>
          <Text style={[styles.retryText, { color: BG, fontFamily: "Inter_600SemiBold" }]}>Try again</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={[styles.root, { backgroundColor: BG }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: topPad + 12, paddingBottom: bottomPad + 120 },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={8}>
          <Feather name="arrow-left" size={22} color={ACCENT + "88"} />
        </Pressable>

        <View style={[styles.emotionBadge, { backgroundColor: ACCENT + "18", borderColor: ACCENT + "44" }]}>
          <Feather name="heart" size={13} color={ACCENT} />
          <Text style={[styles.emotionText, { color: ACCENT, fontFamily: "Inter_500Medium" }]}>
            {emotionName}
          </Text>
        </View>

        <Text style={[styles.title, { color: "#D0E4F4", fontFamily: "Inter_700Bold" }]}>
          Your immersion guide
        </Text>
        <Text style={[styles.subtitle, { color: ACCENT + "66", fontFamily: "Inter_400Regular" }]}>
          AI wrote these phases specifically for {emotionName}. Tap any line to edit it. The voice will read these word for word.
        </Text>

        {levels.map((level, idx) => {
          const color = LEVEL_COLORS[idx] ?? ACCENT;
          const isExpanded = expandedLevel === idx;

          return (
            <Pressable
              key={level.number}
              onPress={() => {
                setExpandedLevel(isExpanded ? null : idx);
                setEditing(null);
              }}
              style={[
                styles.levelCard,
                {
                  backgroundColor: isExpanded ? color + "10" : "#0C1220",
                  borderColor: isExpanded ? color + "55" : "#1A2235",
                },
              ]}
            >
              <View style={styles.levelHeader}>
                <View style={[styles.levelBadge, { backgroundColor: color + "22" }]}>
                  <Text style={[styles.levelNum, { color, fontFamily: "Inter_700Bold" }]}>
                    {idx + 1}
                  </Text>
                </View>
                <Text style={[styles.levelName, { color: isExpanded ? color : "#8AA4C0", fontFamily: "Inter_600SemiBold" }]}>
                  {level.name}
                </Text>
                <Feather
                  name={isExpanded ? "chevron-up" : "chevron-down"}
                  size={16}
                  color={ACCENT + "44"}
                  style={{ marginLeft: "auto" }}
                />
              </View>

              {isExpanded && (
                <View style={styles.cuesContainer}>
                  {(["cue_a", "cue_b", "cue_c"] as const).map((cueKey, cueIdx) => {
                    const isEditingThis = editing?.level === idx && editing?.cue === cueKey;
                    const label = ["0:20", "0:40", "1:00"][cueIdx];

                    return (
                      <View key={cueKey} style={[styles.cueRow, { borderColor: color + "22" }]}>
                        <View style={styles.cueTimeBadge}>
                          <Feather name="mic" size={10} color={color + "77"} />
                          <Text style={[styles.cueTime, { color: color + "77", fontFamily: "Inter_400Regular" }]}>
                            +{label}
                          </Text>
                        </View>
                        {isEditingThis ? (
                          <TextInput
                            style={[
                              styles.cueInput,
                              {
                                color: "#D0E4F4",
                                borderColor: color + "66",
                                backgroundColor: color + "08",
                                fontFamily: "Inter_400Regular",
                              },
                            ]}
                            value={level[cueKey]}
                            onChangeText={(v) => updateCue(idx, cueKey, v)}
                            multiline
                            autoFocus
                            onBlur={() => setEditing(null)}
                          />
                        ) : (
                          <Pressable
                            onPress={(e) => {
                              e.stopPropagation?.();
                              setEditing({ level: idx, cue: cueKey });
                            }}
                            style={styles.cueTextWrap}
                          >
                            <Text style={[styles.cueText, { color: "#B0CCE4", fontFamily: "Inter_400Regular" }]}>
                              {level[cueKey]}
                            </Text>
                            <Feather name="edit-2" size={11} color={color + "44"} style={{ marginTop: 3 }} />
                          </Pressable>
                        )}
                      </View>
                    );
                  })}
                </View>
              )}
            </Pressable>
          );
        })}

        <Pressable onPress={generate} style={styles.regenerateBtn}>
          <Feather name="refresh-cw" size={14} color={ACCENT + "44"} />
          <Text style={[styles.regenerateText, { color: ACCENT + "44", fontFamily: "Inter_400Regular" }]}>
            Regenerate guide
          </Text>
        </Pressable>
      </ScrollView>

      <View
        style={[
          styles.footer,
          {
            backgroundColor: BG,
            borderTopColor: "#1A2235",
            paddingBottom: bottomPad + 16,
          },
        ]}
      >
        <Pressable
          onPress={handleBegin}
          style={({ pressed }) => [
            styles.beginBtn,
            { backgroundColor: ACCENT, opacity: pressed ? 0.9 : 1 },
          ]}
        >
          <Feather name="play" size={18} color={BG} />
          <Text style={[styles.beginBtnText, { color: BG, fontFamily: "Inter_600SemiBold" }]}>
            Begin Session
          </Text>
        </Pressable>
        <Text style={[styles.durationNote, { color: ACCENT + "33", fontFamily: "Inter_400Regular" }]}>
          5 minutes · spoken aloud, one phrase at a time
        </Text>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    paddingHorizontal: 40,
  },
  loadingTitle: { fontSize: 18, marginTop: 8 },
  loadingSubtitle: { fontSize: 14, textAlign: "center", lineHeight: 22 },
  errorText: { fontSize: 15, color: "#D94040", textAlign: "center", lineHeight: 22 },
  retryBtn: {
    marginTop: 8,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  retryText: { fontSize: 15 },
  content: { paddingHorizontal: 20 },
  backBtn: { marginBottom: 20 },
  emotionBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 16,
  },
  emotionText: { fontSize: 13 },
  title: { fontSize: 26, lineHeight: 34, marginBottom: 10 },
  subtitle: { fontSize: 14, lineHeight: 22, marginBottom: 20 },
  levelCard: {
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 10,
    overflow: "hidden",
  },
  levelHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 16,
  },
  levelBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  levelNum: { fontSize: 13 },
  levelName: { fontSize: 15 },
  cuesContainer: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 10,
  },
  cueRow: {
    borderTopWidth: 1,
    paddingTop: 10,
    gap: 6,
  },
  cueTimeBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  cueTime: { fontSize: 11, letterSpacing: 0.5 },
  cueTextWrap: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 6,
  },
  cueText: {
    fontSize: 13,
    lineHeight: 20,
    flex: 1,
  },
  cueInput: {
    fontSize: 13,
    lineHeight: 20,
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    minHeight: 60,
  },
  regenerateBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    marginTop: 4,
  },
  regenerateText: { fontSize: 13 },
  footer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 24,
    paddingTop: 16,
    borderTopWidth: 1,
    alignItems: "center",
  },
  beginBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 16,
    borderRadius: 16,
    width: "100%",
    marginBottom: 8,
  },
  beginBtnText: { fontSize: 17 },
  durationNote: { fontSize: 12 },
});
