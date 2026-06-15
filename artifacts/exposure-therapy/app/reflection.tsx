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
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useExposure } from "@/context/ExposureContext";

function AnxietySlider({
  value,
  onChange,
  color,
}: {
  value: number;
  onChange: (v: number) => void;
  color: string;
}) {
  const colors = useColors();
  return (
    <View style={sliderStyles.container}>
      <View style={sliderStyles.row}>
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
          <Pressable
            key={n}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onChange(n);
            }}
            style={({ pressed }) => [
              sliderStyles.dot,
              {
                backgroundColor: n <= value ? color : colors.secondary,
                borderColor: n === value ? color : colors.border,
                width: n === value ? 36 : 26,
                height: n === value ? 36 : 26,
                borderRadius: n === value ? 18 : 13,
                opacity: pressed ? 0.7 : 1,
              },
            ]}
          >
            <Text
              style={[
                sliderStyles.dotText,
                {
                  color: n <= value ? "#FFF" : colors.mutedForeground,
                  fontFamily: "Inter_600SemiBold",
                  fontSize: n === value ? 13 : 11,
                },
              ]}
            >
              {n}
            </Text>
          </Pressable>
        ))}
      </View>
      <View style={sliderStyles.labels}>
        <Text style={[sliderStyles.labelText, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
          None
        </Text>
        <Text style={[sliderStyles.labelText, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
          Extreme
        </Text>
      </View>
    </View>
  );
}

const sliderStyles = StyleSheet.create({
  container: { gap: 8 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  dot: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
  },
  dotText: {},
  labels: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  labelText: { fontSize: 11 },
});

export default function ReflectionScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { setup, scenarios, sessionMode, saveSession, clearSetup, anxietyBefore: capturedBefore } = useExposure();

  const [anxietyBefore, setAnxietyBefore] = useState(capturedBefore ?? 7);
  const [anxietyAfter, setAnxietyAfter] = useState(capturedBefore !== null ? Math.max(0, capturedBefore - 2) : 4);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const hasCapturedBefore = capturedBefore !== null;
  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? 67 : insets.top;
  const bottomPad = isWeb ? 34 : insets.bottom;

  const reduction = anxietyBefore - anxietyAfter;

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await saveSession({
      sessionMode,
      situation: setup.situation,
      details: setup.details,
      worstCase: setup.worstCase,
      fears: setup.fears,
      avoidances: setup.avoidances,
      completedAt: new Date().toISOString(),
      levelsCompleted: 5,
      anxietyBefore,
      anxietyAfter,
      note,
      scenarios: scenarios.length > 0 ? scenarios : undefined,
    });
    clearSetup();
    router.replace("/(tabs)");
  };

  return (
    <KeyboardAvoidingView
      style={[styles.root, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: topPad + 24, paddingBottom: bottomPad + 100 },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.celebration}>
          <View
            style={[
              styles.celebIcon,
              { backgroundColor: colors.primary + "22", borderColor: colors.primary + "44" },
            ]}
          >
            <Feather name="check-circle" size={36} color={colors.primary} />
          </View>
          <Text style={[styles.celebTitle, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>
            Session complete
          </Text>
          <Text style={[styles.celebSituation, { color: colors.primary, fontFamily: "Inter_500Medium" }]}>
            {setup.situation || "Exposure therapy"}
          </Text>
          <Text style={[styles.celebSub, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
            You stayed with the discomfort. That's how fear loses its power.
          </Text>
        </View>

        {reduction > 0 && (
          <View style={[styles.reductionCard, { backgroundColor: colors.primary + "15", borderColor: colors.primary + "33" }]}>
            <Feather name="trending-down" size={20} color={colors.primary} />
            <View>
              <Text style={[styles.reductionTitle, { color: colors.primary, fontFamily: "Inter_700Bold" }]}>
                Anxiety reduced by {reduction} point{reduction !== 1 ? "s" : ""}
              </Text>
              <Text style={[styles.reductionSub, { color: colors.primary + "99", fontFamily: "Inter_400Regular" }]}>
                From {anxietyBefore} → {anxietyAfter}
              </Text>
            </View>
          </View>
        )}

        {hasCapturedBefore ? (
          <View style={[styles.beforeCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.beforeRow}>
              <View>
                <Text style={[styles.beforeLabel, { color: colors.mutedForeground, fontFamily: "Inter_500Medium" }]}>
                  ANXIETY BEFORE SESSION
                </Text>
                <Text style={[styles.beforeSub, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
                  Captured right before you began
                </Text>
              </View>
              <View style={[styles.beforeBadge, { backgroundColor: colors.destructive + "18", borderColor: colors.destructive + "33" }]}>
                <Text style={[styles.beforeScore, { color: colors.destructive, fontFamily: "Inter_700Bold" }]}>
                  {anxietyBefore}
                </Text>
                <Text style={[styles.beforeOf, { color: colors.destructive + "77", fontFamily: "Inter_400Regular" }]}>
                  /10
                </Text>
              </View>
            </View>
          </View>
        ) : (
          <View style={[styles.section, { borderColor: colors.border }]}>
            <Text style={[styles.sectionTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>
              Anxiety before
            </Text>
            <Text style={[styles.sectionSub, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
              How anxious were you at the start?
            </Text>
            <AnxietySlider value={anxietyBefore} onChange={setAnxietyBefore} color={colors.destructive} />
          </View>
        )}

        <View style={[styles.section, { borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>
            Anxiety after
          </Text>
          <Text style={[styles.sectionSub, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
            How do you feel right now?
          </Text>
          <AnxietySlider value={anxietyAfter} onChange={setAnxietyAfter} color={colors.primary} />
        </View>

        <View style={[styles.section, { borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>
            Notes
          </Text>
          <Text style={[styles.sectionSub, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
            What did you notice? (optional)
          </Text>
          <TextInput
            style={[
              styles.noteInput,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                color: colors.foreground,
                fontFamily: "Inter_400Regular",
              },
            ]}
            placeholder="e.g. I noticed the anxiety peaked then dropped..."
            placeholderTextColor={colors.mutedForeground}
            value={note}
            onChangeText={setNote}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />
        </View>

        <View style={[styles.fearsSummary, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.summaryLabel, { color: colors.mutedForeground, fontFamily: "Inter_500Medium" }]}>
            FEARS YOU FACED
          </Text>
          {setup.fears.map((fear, i) => (
            <View key={i} style={styles.fearRow}>
              <View style={[styles.fearCheck, { backgroundColor: colors.primary + "22" }]}>
                <Feather name="check" size={11} color={colors.primary} />
              </View>
              <Text style={[styles.fearText, { color: colors.foreground, fontFamily: "Inter_400Regular" }]}>
                {fear}
              </Text>
            </View>
          ))}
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
          onPress={handleSave}
          disabled={saving}
          style={({ pressed }) => [
            styles.saveBtn,
            { backgroundColor: colors.primary, opacity: pressed || saving ? 0.8 : 1 },
          ]}
        >
          <Feather name="save" size={18} color={colors.primaryForeground} />
          <Text style={[styles.saveBtnText, { color: colors.primaryForeground, fontFamily: "Inter_600SemiBold" }]}>
            Save & Finish
          </Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 24 },
  celebration: { alignItems: "center", marginBottom: 28, paddingTop: 8 },
  celebIcon: {
    width: 72,
    height: 72,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    marginBottom: 20,
  },
  celebTitle: { fontSize: 28, marginBottom: 6 },
  celebSituation: { fontSize: 15, marginBottom: 12 },
  celebSub: { fontSize: 14, lineHeight: 22, textAlign: "center" },
  reductionCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 24,
  },
  reductionTitle: { fontSize: 15 },
  reductionSub: { fontSize: 13, marginTop: 2 },
  section: {
    borderBottomWidth: 1,
    paddingBottom: 24,
    marginBottom: 24,
    gap: 12,
  },
  sectionTitle: { fontSize: 16 },
  sectionSub: { fontSize: 13, marginTop: -4 },
  noteInput: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    fontSize: 14,
    minHeight: 100,
    lineHeight: 22,
  },
  beforeCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    marginBottom: 24,
  },
  beforeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  beforeLabel: { fontSize: 11, letterSpacing: 1, marginBottom: 4 },
  beforeSub: { fontSize: 12 },
  beforeBadge: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 2,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  beforeScore: { fontSize: 28, lineHeight: 32 },
  beforeOf: { fontSize: 14 },
  fearsSummary: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    gap: 10,
    marginBottom: 8,
  },
  summaryLabel: {
    fontSize: 11,
    letterSpacing: 1,
    marginBottom: 4,
  },
  fearRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  fearCheck: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  fearText: { fontSize: 14, flex: 1 },
  footer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 24,
    paddingTop: 16,
    borderTopWidth: 1,
  },
  saveBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 16,
    borderRadius: 16,
  },
  saveBtnText: { fontSize: 17 },
});
