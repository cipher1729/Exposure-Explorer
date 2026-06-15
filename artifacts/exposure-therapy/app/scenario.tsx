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
import { useColors } from "@/hooks/useColors";
import { useExposure, type ScenarioLevel } from "@/context/ExposureContext";

const API_BASE = process.env.EXPO_PUBLIC_DOMAIN
  ? `https://${process.env.EXPO_PUBLIC_DOMAIN}/api`
  : "http://localhost:8080/api";

export default function ScenarioScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { setup, setScenarios } = useExposure();

  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? 67 : insets.top;
  const bottomPad = isWeb ? 34 : insets.bottom;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [levels, setLevels] = useState<ScenarioLevel[]>([]);
  const [expandedLevel, setExpandedLevel] = useState<number | null>(0);
  const [editing, setEditing] = useState<{ level: number; cue: "cue_a" | "cue_b" | "cue_c" } | null>(null);

  const levelColors = ["#E8A87C", "#E07B54", "#D05830", "#B84020", "#A03010"];

  useEffect(() => {
    generate();
  }, []);

  const generate = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/generate-scenarios`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          situation: setup.situation,
          details: setup.details,
          worstCase: setup.worstCase,
          fears: setup.fears,
          avoidances: setup.avoidances,
        }),
      });
      const text = await res.text();
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      const data = JSON.parse(text);
      if (!data.levels || !Array.isArray(data.levels)) throw new Error("Invalid response");
      setLevels(data.levels);
      setExpandedLevel(0);
    } catch (e: any) {
      setError(e.message ?? "Failed to generate scenarios");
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
      <View style={[styles.centered, { backgroundColor: "#080C14" }]}>
        <ActivityIndicator size="large" color="#E07B54" />
        <Text style={[styles.loadingTitle, { fontFamily: "Inter_600SemiBold" }]}>
          Building your scenarios
        </Text>
        <Text style={[styles.loadingSubtitle, { fontFamily: "Inter_400Regular" }]}>
          Writing specific, escalating scripts{"\n"}for your session…
        </Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.centered, { backgroundColor: "#080C14" }]}>
        <Feather name="alert-circle" size={40} color="#D94040" />
        <Text style={[styles.errorText, { fontFamily: "Inter_500Medium" }]}>{error}</Text>
        <Pressable onPress={generate} style={styles.retryBtn}>
          <Text style={[styles.retryText, { fontFamily: "Inter_600SemiBold" }]}>Try again</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={[styles.root, { backgroundColor: colors.background }]}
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
          <Feather name="arrow-left" size={22} color={colors.foreground} />
        </Pressable>

        <View style={[styles.situationBadge, { backgroundColor: colors.primary + "18", borderColor: colors.primary + "44" }]}>
          <Feather name="target" size={13} color={colors.primary} />
          <Text style={[styles.situationText, { color: colors.primary, fontFamily: "Inter_500Medium" }]}>
            {setup.situation}
          </Text>
        </View>

        <Text style={[styles.title, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>
          Your exposure script
        </Text>
        <Text style={[styles.subtitle, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
          AI wrote these specific scenarios for your session. Tap any line to edit it. The voice will read these word for word.
        </Text>

        {levels.map((level, idx) => {
          const color = levelColors[idx] ?? "#E07B54";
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
                  backgroundColor: isExpanded ? color + "10" : colors.card,
                  borderColor: isExpanded ? color + "55" : colors.border,
                },
              ]}
            >
              <View style={styles.levelHeader}>
                <View style={[styles.levelBadge, { backgroundColor: color + "22" }]}>
                  <Text style={[styles.levelNum, { color, fontFamily: "Inter_700Bold" }]}>
                    L{level.number}
                  </Text>
                </View>
                <Text style={[styles.levelName, { color: isExpanded ? color : colors.foreground, fontFamily: "Inter_600SemiBold" }]}>
                  {level.name}
                </Text>
                <Feather
                  name={isExpanded ? "chevron-up" : "chevron-down"}
                  size={16}
                  color={colors.mutedForeground}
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
                          <Feather name="mic" size={10} color={color + "88"} />
                          <Text style={[styles.cueTime, { color: color + "88", fontFamily: "Inter_400Regular" }]}>
                            +{label}
                          </Text>
                        </View>
                        {isEditingThis ? (
                          <TextInput
                            style={[
                              styles.cueInput,
                              {
                                color: colors.foreground,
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
                            <Text style={[styles.cueText, { color: colors.foreground, fontFamily: "Inter_400Regular" }]}>
                              {level[cueKey]}
                            </Text>
                            <Feather name="edit-2" size={11} color={color + "55"} style={{ marginTop: 3 }} />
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
          <Feather name="refresh-cw" size={14} color={colors.mutedForeground} />
          <Text style={[styles.regenerateText, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
            Regenerate all scenarios
          </Text>
        </Pressable>
      </ScrollView>

      <View
        style={[
          styles.footer,
          {
            backgroundColor: colors.background,
            borderTopColor: colors.border,
            paddingBottom: bottomPad + 16,
          },
        ]}
      >
        <Pressable
          onPress={handleBegin}
          style={({ pressed }) => [
            styles.beginBtn,
            { backgroundColor: colors.primary, opacity: pressed ? 0.9 : 1 },
          ]}
        >
          <Feather name="play" size={18} color={colors.primaryForeground} />
          <Text style={[styles.beginBtnText, { color: colors.primaryForeground, fontFamily: "Inter_600SemiBold" }]}>
            Begin Session
          </Text>
        </Pressable>
        <Text style={[styles.durationNote, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
          5 minutes · these exact words, spoken aloud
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
  loadingTitle: { fontSize: 18, color: "#F0EAE3", marginTop: 8 },
  loadingSubtitle: { fontSize: 14, color: "#5E6B82", textAlign: "center", lineHeight: 22 },
  errorText: { fontSize: 15, color: "#D94040", textAlign: "center", lineHeight: 22 },
  retryBtn: {
    marginTop: 8,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: "#E07B54",
  },
  retryText: { color: "#080C14", fontSize: 15 },
  content: { paddingHorizontal: 20 },
  backBtn: { marginBottom: 20 },
  situationBadge: {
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
  situationText: { fontSize: 13 },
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
