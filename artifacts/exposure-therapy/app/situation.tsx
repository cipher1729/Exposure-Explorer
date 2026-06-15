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

const PRESET_SITUATIONS = [
  "Upcoming meeting",
  "Public speaking",
  "Job interviews",
  "Confrontation",
  "Social gatherings",
  "Flying",
  "Heights",
  "Medical appointments",
  "Driving",
  "Crowded places",
  "Being alone",
  "Spiders or insects",
];

export default function SituationScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { setup, setSetup } = useExposure();

  const [selected, setSelected] = useState(setup.situation || "");
  const [customText, setCustomText] = useState("");
  const [showCustom, setShowCustom] = useState(false);

  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? 67 : insets.top;
  const bottomPad = isWeb ? 34 : insets.bottom;

  const handleSelect = (sit: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelected(sit);
    setShowCustom(false);
  };

  const handleCustomToggle = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setShowCustom(true);
    setSelected("");
  };

  const activeSituation = showCustom ? customText.trim() : selected;

  const handleContinue = () => {
    if (!activeSituation) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSetup({ ...setup, situation: activeSituation, details: "", worstCase: "", fears: [] });
    router.push("/details");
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
        <Pressable
          onPress={() => router.back()}
          style={styles.backBtn}
          hitSlop={8}
        >
          <Feather name="arrow-left" size={22} color={colors.foreground} />
        </Pressable>

        <View style={styles.stepBadge}>
          {[0, 1, 2].map((i) => (
            <View
              key={i}
              style={[
                styles.stepDot,
                {
                  backgroundColor: i === 0 ? colors.primary : colors.border,
                  width: i === 0 ? 20 : 8,
                },
              ]}
            />
          ))}
        </View>

        <Text style={[styles.title, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>
          What situation do you{"\n"}want to face?
        </Text>
        <Text style={[styles.subtitle, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
          Choose a situation you've been avoiding or feeling anxious about.
        </Text>

        <View style={styles.grid}>
          {PRESET_SITUATIONS.map((sit) => (
            <Pressable
              key={sit}
              onPress={() => handleSelect(sit)}
              style={({ pressed }) => [
                styles.chip,
                {
                  backgroundColor:
                    selected === sit ? colors.primary + "22" : colors.card,
                  borderColor:
                    selected === sit ? colors.primary : colors.border,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  {
                    color: selected === sit ? colors.primary : colors.foreground,
                    fontFamily: selected === sit ? "Inter_600SemiBold" : "Inter_400Regular",
                  },
                ]}
              >
                {sit}
              </Text>
            </Pressable>
          ))}
          <Pressable
            onPress={handleCustomToggle}
            style={({ pressed }) => [
              styles.chip,
              {
                backgroundColor: showCustom ? colors.primary + "22" : colors.card,
                borderColor: showCustom ? colors.primary : colors.border,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <Feather
              name="edit-2"
              size={13}
              color={showCustom ? colors.primary : colors.mutedForeground}
              style={{ marginRight: 4 }}
            />
            <Text
              style={[
                styles.chipText,
                {
                  color: showCustom ? colors.primary : colors.mutedForeground,
                  fontFamily: showCustom ? "Inter_600SemiBold" : "Inter_400Regular",
                },
              ]}
            >
              Other…
            </Text>
          </Pressable>
        </View>

        {showCustom && (
          <TextInput
            style={[
              styles.customInput,
              {
                backgroundColor: colors.card,
                borderColor: colors.primary,
                color: colors.foreground,
                fontFamily: "Inter_400Regular",
              },
            ]}
            placeholder="Describe your situation"
            placeholderTextColor={colors.mutedForeground}
            value={customText}
            onChangeText={setCustomText}
            autoFocus
            returnKeyType="done"
          />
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
          disabled={!activeSituation}
          style={({ pressed }) => [
            styles.continueBtn,
            {
              backgroundColor: activeSituation ? colors.primary : colors.muted,
              opacity: pressed ? 0.9 : 1,
            },
          ]}
        >
          <Text
            style={[
              styles.continueBtnText,
              {
                color: activeSituation ? colors.primaryForeground : colors.mutedForeground,
                fontFamily: "Inter_600SemiBold",
              },
            ]}
          >
            Continue
          </Text>
          <Feather
            name="arrow-right"
            size={18}
            color={activeSituation ? colors.primaryForeground : colors.mutedForeground}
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
  stepBadge: { flexDirection: "row", gap: 6, marginBottom: 24 },
  stepDot: { width: 8, height: 8, borderRadius: 4 },
  title: { fontSize: 28, lineHeight: 36, marginBottom: 10 },
  subtitle: { fontSize: 15, lineHeight: 22, marginBottom: 28 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 24,
    borderWidth: 1,
  },
  chipText: { fontSize: 14 },
  customInput: {
    marginTop: 16,
    borderWidth: 1.5,
    borderRadius: 14,
    padding: 16,
    fontSize: 15,
  },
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
