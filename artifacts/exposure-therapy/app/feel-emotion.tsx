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
import { useExposure } from "@/context/ExposureContext";

const PRESET_EMOTIONS = [
  "Grief", "Rage", "Shame", "Loneliness",
  "Dread", "Despair", "Guilt", "Heartbreak",
  "Numbness", "Envy", "Humiliation", "Abandonment",
];

const BG = "#060A14";
const ACCENT = "#7BA3C8";

export default function FeelEmotionScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { setSetup, setSessionMode, setEmotionName, setScenarios } = useExposure();

  const [selected, setSelected] = useState("");
  const [custom, setCustom] = useState("");

  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? 67 : insets.top;
  const bottomPad = isWeb ? 34 : insets.bottom;

  const emotion = custom.trim() || selected;
  const canContinue = emotion.length > 0;

  const handleSelect = (e: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelected(e);
    setCustom("");
  };

  const handleContinue = () => {
    if (!canContinue) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSessionMode("emotion");
    setEmotionName(emotion);
    setScenarios([]);
    setSetup({
      situation: emotion,
      details: "",
      worstCase: "",
      fears: [],
      avoidances: [],
    });
    router.push("/feel-script");
  };

  return (
    <KeyboardAvoidingView
      style={[styles.root, { backgroundColor: BG }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: topPad + 16, paddingBottom: bottomPad + 120 },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={12}>
          <Feather name="arrow-left" size={22} color={ACCENT + "88"} />
        </Pressable>

        <View style={[styles.iconWrap, { borderColor: ACCENT + "33" }]}>
          <Feather name="heart" size={26} color={ACCENT} />
        </View>

        <Text style={[styles.title, { color: ACCENT, fontFamily: "Inter_700Bold" }]}>
          What do you need to feel?
        </Text>
        <Text style={[styles.subtitle, { color: ACCENT + "77", fontFamily: "Inter_400Regular" }]}>
          Name an emotion you've been keeping at arm's length.{"\n"}You're going to let it fully in.
        </Text>

        <View style={styles.presetsGrid}>
          {PRESET_EMOTIONS.map((e) => {
            const isActive = selected === e && !custom.trim();
            return (
              <Pressable
                key={e}
                onPress={() => handleSelect(e)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: isActive ? ACCENT + "22" : "#0C1220",
                    borderColor: isActive ? ACCENT + "66" : "#1A2235",
                  },
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    {
                      color: isActive ? ACCENT : ACCENT + "55",
                      fontFamily: isActive ? "Inter_600SemiBold" : "Inter_400Regular",
                    },
                  ]}
                >
                  {e}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={[styles.customWrap, { borderColor: custom.trim() ? ACCENT + "55" : "#1A2235" }]}>
          <Feather name="edit-3" size={14} color={ACCENT + "55"} style={styles.customIcon} />
          <TextInput
            style={[styles.customInput, { color: "#E0EAF4", fontFamily: "Inter_400Regular" }]}
            placeholder="Or type your own…"
            placeholderTextColor={ACCENT + "33"}
            value={custom}
            onChangeText={(v) => {
              setCustom(v);
              if (v.trim()) setSelected("");
            }}
            returnKeyType="done"
            autoCapitalize="words"
          />
        </View>

        {emotion.length > 0 && (
          <View style={[styles.confirmBadge, { backgroundColor: ACCENT + "12", borderColor: ACCENT + "33" }]}>
            <Feather name="check" size={13} color={ACCENT} />
            <Text style={[styles.confirmText, { color: ACCENT, fontFamily: "Inter_500Medium" }]}>
              Feeling: {emotion}
            </Text>
          </View>
        )}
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
          onPress={handleContinue}
          disabled={!canContinue}
          style={({ pressed }) => [
            styles.continueBtn,
            {
              backgroundColor: canContinue ? ACCENT : ACCENT + "22",
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          <Feather
            name="arrow-right"
            size={18}
            color={canContinue ? "#060A14" : ACCENT + "44"}
          />
          <Text
            style={[
              styles.continueBtnText,
              {
                color: canContinue ? "#060A14" : ACCENT + "44",
                fontFamily: "Inter_700Bold",
              },
            ]}
          >
            Generate My Session
          </Text>
        </Pressable>
        <Text style={[styles.hint, { color: ACCENT + "33", fontFamily: "Inter_400Regular" }]}>
          AI will write a personal 5-minute guide
        </Text>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 24 },
  backBtn: { marginBottom: 28 },
  iconWrap: {
    width: 60,
    height: 60,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  title: { fontSize: 28, letterSpacing: -0.5, marginBottom: 12, lineHeight: 36 },
  subtitle: { fontSize: 14, lineHeight: 22, marginBottom: 28 },
  presetsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 20,
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
  },
  chipText: { fontSize: 14 },
  customWrap: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: "#0C1220",
    marginBottom: 20,
    gap: 8,
  },
  customIcon: { marginTop: 1 },
  customInput: { flex: 1, fontSize: 15 },
  confirmBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    alignSelf: "flex-start",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  confirmText: { fontSize: 14 },
  footer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 24,
    paddingTop: 16,
    borderTopWidth: 1,
    alignItems: "center",
    gap: 8,
  },
  continueBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 18,
    borderRadius: 18,
    width: "100%",
  },
  continueBtnText: { fontSize: 17 },
  hint: { fontSize: 12 },
});
