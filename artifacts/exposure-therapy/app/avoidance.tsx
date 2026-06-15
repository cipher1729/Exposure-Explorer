import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useExposure } from "@/context/ExposureContext";
import { TagInput } from "@/components/TagInput";

const AVOIDANCE_SUGGESTIONS: Record<string, string[]> = {
  "Public speaking": ["Cancel the event", "Ask someone else", "Use excessive notes", "Avoid eye contact", "Rush through it", "Over-rehearse"],
  "Social gatherings": ["Leave early", "Stay on phone", "Avoid parties entirely", "Only go with someone", "Stay near the exit"],
  "Flying": ["Drive instead", "Cancel the trip", "Take sedatives", "Grip the armrest", "Distract with phone"],
  "Heights": ["Take the stairs", "Avoid windows", "Look at feet only", "Hold onto rails tightly"],
  "Medical appointments": ["Cancel appointments", "Reschedule repeatedly", "Avoid reading results", "Go only when forced"],
  "Job interviews": ["Turn down opportunities", "Over-prepare excessively", "Memorize scripts", "Call in sick"],
  default: ["Avoid the situation entirely", "Leave early", "Distract yourself", "Ask for reassurance", "Use safety behaviors", "Keep phone in hand"],
};

export default function AvoidanceScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { setup, setSetup } = useExposure();

  const [avoidances, setAvoidances] = useState<string[]>(setup.avoidances);

  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? 67 : insets.top;
  const bottomPad = isWeb ? 34 : insets.bottom;

  const suggestions =
    AVOIDANCE_SUGGESTIONS[setup.situation] ?? AVOIDANCE_SUGGESTIONS.default;

  const handleContinue = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    setSetup({ ...setup, avoidances });
    router.push("/scenario");
  };

  return (
    <KeyboardAvoidingView
      style={[styles.root, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: topPad + 16, paddingBottom: bottomPad + 100 },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={8}>
          <Feather name="arrow-left" size={22} color={colors.foreground} />
        </Pressable>

        <View style={styles.stepBadge}>
          {[0, 1, 2, 3].map((i) => (
            <View
              key={i}
              style={[
                styles.stepDot,
                {
                  backgroundColor: colors.primary,
                  width: i === 3 ? 20 : 8,
                  opacity: i === 3 ? 1 : 0.45,
                },
              ]}
            />
          ))}
        </View>

        <View style={[styles.situationBadge, { backgroundColor: colors.primary + "18", borderColor: colors.primary + "44" }]}>
          <Feather name="target" size={13} color={colors.primary} />
          <Text style={[styles.situationText, { color: colors.primary, fontFamily: "Inter_500Medium" }]}>
            {setup.situation}
          </Text>
        </View>

        <Text style={[styles.title, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>
          How do you avoid{"\n"}this situation?
        </Text>
        <Text style={[styles.subtitle, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
          Avoidance feels like relief — but it keeps fear alive. Name your escape routes so you can resist them.
        </Text>

        <TagInput
          tags={avoidances}
          onChangeTags={setAvoidances}
          placeholder="e.g. Cancel the event"
          suggestions={suggestions}
        />

        <View style={[styles.infoBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Feather name="shield-off" size={16} color={colors.accent} />
          <Text style={[styles.infoText, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
            During the session, you'll feel the urge to use these behaviors. The goal is to notice the urge and let it pass without acting.
          </Text>
        </View>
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
          onPress={handleContinue}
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
          5 minutes · 5 escalating levels
        </Text>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 24 },
  backBtn: { marginBottom: 24 },
  stepBadge: { flexDirection: "row", gap: 6, marginBottom: 20 },
  stepDot: { width: 8, height: 8, borderRadius: 4 },
  situationBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 20,
  },
  situationText: { fontSize: 13 },
  title: { fontSize: 28, lineHeight: 36, marginBottom: 10 },
  subtitle: { fontSize: 15, lineHeight: 22, marginBottom: 24 },
  infoBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    marginTop: 24,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
  },
  infoText: { fontSize: 14, lineHeight: 20, flex: 1 },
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
  durationNote: { fontSize: 13 },
});
