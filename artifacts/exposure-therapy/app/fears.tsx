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

const FEAR_SUGGESTIONS: Record<string, string[]> = {
  "Public speaking": ["I'll forget what to say", "People will judge me", "I'll embarrass myself", "My voice will shake", "I'll go blank"],
  "Social gatherings": ["I'll say something wrong", "No one will talk to me", "I'll look awkward", "People won't like me"],
  "Flying": ["The plane will crash", "I'll panic and can't escape", "I'll feel trapped", "Turbulence will be dangerous"],
  "Heights": ["I'll fall", "I'll lose control and jump", "My legs will give out", "I'll freeze in fear"],
  "Medical appointments": ["They'll find something terrible", "I'll faint", "The pain will be unbearable", "I'll lose control"],
  "Job interviews": ["I'll go blank", "They'll see I'm not qualified", "I'll visibly sweat or shake", "I'll say something stupid"],
  default: ["Something bad will happen", "I'll lose control", "I won't be able to cope", "Others will notice my anxiety", "I'll embarrass myself"],
};

export default function FearsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { setup, setSetup } = useExposure();

  const [fears, setFears] = useState<string[]>(setup.fears);

  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? 67 : insets.top;
  const bottomPad = isWeb ? 34 : insets.bottom;

  const suggestions =
    FEAR_SUGGESTIONS[setup.situation] ?? FEAR_SUGGESTIONS.default;

  const handleContinue = () => {
    if (fears.length === 0) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSetup({ ...setup, fears });
    router.push("/avoidance");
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
                  backgroundColor: i <= 2 ? colors.primary : colors.border,
                  width: i === 2 ? 20 : 8,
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
          What do you fear{"\n"}will happen?
        </Text>
        <Text style={[styles.subtitle, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
          Be specific. What's the worst case you're anticipating?
        </Text>

        <TagInput
          tags={fears}
          onChangeTags={setFears}
          placeholder="e.g. I'll embarrass myself"
          suggestions={suggestions}
        />

        {fears.length === 0 && (
          <View style={[styles.emptyHint, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Feather name="info" size={15} color={colors.mutedForeground} />
            <Text style={[styles.emptyHintText, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
              Add at least one fear to continue. Your fears will guide the session.
            </Text>
          </View>
        )}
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
          disabled={fears.length === 0}
          style={({ pressed }) => [
            styles.continueBtn,
            {
              backgroundColor: fears.length > 0 ? colors.primary : colors.muted,
              opacity: pressed ? 0.9 : 1,
            },
          ]}
        >
          <Text
            style={[
              styles.continueBtnText,
              {
                color: fears.length > 0 ? colors.primaryForeground : colors.mutedForeground,
                fontFamily: "Inter_600SemiBold",
              },
            ]}
          >
            Continue
          </Text>
          <Feather
            name="arrow-right"
            size={18}
            color={fears.length > 0 ? colors.primaryForeground : colors.mutedForeground}
          />
        </Pressable>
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
  emptyHint: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    marginTop: 20,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  emptyHintText: { fontSize: 14, lineHeight: 20, flex: 1 },
  footer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 24,
    paddingTop: 16,
    borderTopWidth: 1,
  },
  continueBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 16,
    borderRadius: 16,
  },
  continueBtnText: { fontSize: 17 },
});
