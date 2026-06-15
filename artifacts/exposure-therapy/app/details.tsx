import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useRef, useState } from "react";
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

type RecordingField = "details" | "worstCase" | null;

function useSpeechInput(
  setDetails: (v: string | ((p: string) => string)) => void,
  setWorstCase: (v: string | ((p: string) => string)) => void
) {
  const [isRecording, setIsRecording] = useState<RecordingField>(null);
  const recognitionRef = useRef<any>(null);

  const toggle = (field: "details" | "worstCase") => {
    if (Platform.OS !== "web") return;
    const SR =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;
    if (!SR) return;

    if (isRecording === field) {
      recognitionRef.current?.stop();
      setIsRecording(null);
      return;
    }
    recognitionRef.current?.stop();

    const r = new SR();
    r.continuous = true;
    r.interimResults = false;
    r.lang = "en-US";
    r.onresult = (e: any) => {
      const text = Array.from(e.results as any[])
        .slice(e.resultIndex)
        .map((res: any) => res[0].transcript)
        .join(" ")
        .trim();
      if (field === "details") setDetails((p) => (p ? p + " " + text : text));
      else setWorstCase((p) => (p ? p + " " + text : text));
    };
    r.onerror = () => setIsRecording(null);
    r.onend = () => setIsRecording(null);
    recognitionRef.current = r;
    r.start();
    setIsRecording(field);
  };

  return { isRecording, toggle };
}

export default function DetailsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { setup, setSetup } = useExposure();

  const [details, setDetails] = useState(setup.details);
  const [worstCase, setWorstCase] = useState(setup.worstCase);

  const worstCaseRef = useRef<TextInput>(null);
  const { isRecording, toggle: toggleMic } = useSpeechInput(setDetails, setWorstCase);

  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? 67 : insets.top;
  const bottomPad = isWeb ? 34 : insets.bottom;

  const canContinue = details.trim().length > 0;

  const handleContinue = () => {
    if (!canContinue) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSetup({ ...setup, details: details.trim(), worstCase: worstCase.trim() });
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
          { paddingTop: topPad + 16, paddingBottom: bottomPad + 120 },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={8}>
          <Feather name="arrow-left" size={22} color={colors.foreground} />
        </Pressable>

        <View style={styles.stepBadge}>
          {[0, 1, 2].map((i) => (
            <View
              key={i}
              style={[
                styles.stepDot,
                {
                  backgroundColor: i <= 1 ? colors.primary : colors.border,
                  width: i === 1 ? 20 : 8,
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
          What's the{"\n"}full picture?
        </Text>
        <Text style={[styles.subtitle, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
          The more specific you are, the more targeted your session will be. The AI uses these details to write your exact scenario.
        </Text>

        <View style={styles.fieldGroup}>
          <View style={styles.fieldLabelRow}>
            <View style={styles.fieldLabel}>
              <Feather name="file-text" size={14} color={colors.primary} />
              <Text style={[styles.fieldLabelText, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>
                What's happening?
              </Text>
            </View>
            {isWeb && (
              <Pressable
                onPress={() => toggleMic("details")}
                style={[
                  styles.micBtn,
                  {
                    backgroundColor: isRecording === "details" ? colors.primary : colors.card,
                    borderColor: isRecording === "details" ? colors.primary : colors.border,
                  },
                ]}
                hitSlop={8}
              >
                <Feather
                  name={isRecording === "details" ? "mic-off" : "mic"}
                  size={14}
                  color={isRecording === "details" ? colors.primaryForeground : colors.mutedForeground}
                />
                <Text style={[styles.micBtnText, { color: isRecording === "details" ? colors.primaryForeground : colors.mutedForeground, fontFamily: "Inter_500Medium" }]}>
                  {isRecording === "details" ? "Stop" : "Dictate"}
                </Text>
              </Pressable>
            )}
          </View>
          <Text style={[styles.fieldHint, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
            Include specifics — dates, numbers, what's already been tried, who's involved.
          </Text>
          <TextInput
            style={[
              styles.textArea,
              {
                backgroundColor: isRecording === "details" ? colors.primary + "08" : colors.card,
                borderColor: isRecording === "details" ? colors.primary : details.length > 0 ? colors.primary + "66" : colors.border,
                color: colors.foreground,
                fontFamily: "Inter_400Regular",
              },
            ]}
            placeholder={`e.g. I have a 1:1 with my director on Thursday to present Q3 results. I haven't hit my targets, I've barely prepared, and my manager barely looked at me in last week's all-hands. Two colleagues got promoted last month and I didn't.`}
            placeholderTextColor={colors.mutedForeground}
            value={details}
            onChangeText={setDetails}
            multiline
            numberOfLines={5}
            textAlignVertical="top"
            returnKeyType="next"
            onSubmitEditing={() => worstCaseRef.current?.focus()}
            blurOnSubmit={false}
          />
          <Text style={[styles.charCount, { color: colors.mutedForeground + "88", fontFamily: "Inter_400Regular" }]}>
            {details.length} chars
          </Text>
        </View>

        <View style={[styles.fieldGroup, { marginTop: 8 }]}>
          <View style={styles.fieldLabelRow}>
            <View style={styles.fieldLabel}>
              <Feather name="alert-triangle" size={14} color={colors.accent} />
              <Text style={[styles.fieldLabelText, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>
                What's the worst outcome you're imagining?
              </Text>
            </View>
            {isWeb && (
              <Pressable
                onPress={() => toggleMic("worstCase")}
                style={[
                  styles.micBtn,
                  {
                    backgroundColor: isRecording === "worstCase" ? colors.primary : colors.card,
                    borderColor: isRecording === "worstCase" ? colors.primary : colors.border,
                  },
                ]}
                hitSlop={8}
              >
                <Feather
                  name={isRecording === "worstCase" ? "mic-off" : "mic"}
                  size={14}
                  color={isRecording === "worstCase" ? colors.primaryForeground : colors.mutedForeground}
                />
                <Text style={[styles.micBtnText, { color: isRecording === "worstCase" ? colors.primaryForeground : colors.mutedForeground, fontFamily: "Inter_500Medium" }]}>
                  {isRecording === "worstCase" ? "Stop" : "Dictate"}
                </Text>
              </Pressable>
            )}
          </View>
          <Text style={[styles.fieldHint, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
            Optional — but naming the catastrophe makes the session more powerful.
          </Text>
          <TextInput
            ref={worstCaseRef}
            style={[
              styles.textArea,
              styles.textAreaShort,
              {
                backgroundColor: isRecording === "worstCase" ? colors.primary + "08" : colors.card,
                borderColor: isRecording === "worstCase" ? colors.primary : worstCase.length > 0 ? colors.accent + "66" : colors.border,
                color: colors.foreground,
                fontFamily: "Inter_400Regular",
              },
            ]}
            placeholder={`e.g. My director says my performance is unacceptable in front of the team, I get put on a PIP, and I lose the credibility I've spent years building.`}
            placeholderTextColor={colors.mutedForeground}
            value={worstCase}
            onChangeText={setWorstCase}
            multiline
            numberOfLines={3}
            textAlignVertical="top"
          />
        </View>

        <View style={[styles.aiNote, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Feather name="cpu" size={14} color={colors.mutedForeground} />
          <Text style={[styles.aiNoteText, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
            These details are sent to AI to write your personalized exposure script. They're never stored beyond your session.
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
          disabled={!canContinue}
          style={({ pressed }) => [
            styles.continueBtn,
            {
              backgroundColor: canContinue ? colors.primary : colors.muted,
              opacity: pressed ? 0.9 : 1,
            },
          ]}
        >
          <Text
            style={[
              styles.continueBtnText,
              {
                color: canContinue ? colors.primaryForeground : colors.mutedForeground,
                fontFamily: "Inter_600SemiBold",
              },
            ]}
          >
            Continue
          </Text>
          <Feather
            name="arrow-right"
            size={18}
            color={canContinue ? colors.primaryForeground : colors.mutedForeground}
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
  stepBadge: { flexDirection: "row", gap: 6, marginBottom: 20, alignItems: "center" },
  stepDot: { height: 8, borderRadius: 4 },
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
  subtitle: { fontSize: 15, lineHeight: 22, marginBottom: 28 },
  fieldGroup: { marginBottom: 20 },
  fieldLabelRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 6 },
  fieldLabel: { flexDirection: "row", alignItems: "center", gap: 8, flex: 1 },
  fieldLabelText: { fontSize: 15 },
  micBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
  },
  micBtnText: { fontSize: 12 },
  fieldHint: { fontSize: 13, lineHeight: 19, marginBottom: 10 },
  textArea: {
    borderWidth: 1.5,
    borderRadius: 14,
    padding: 14,
    fontSize: 14,
    lineHeight: 22,
    minHeight: 130,
  },
  textAreaShort: { minHeight: 90 },
  charCount: { fontSize: 11, textAlign: "right", marginTop: 4 },
  aiNote: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 4,
  },
  aiNoteText: { fontSize: 13, lineHeight: 19, flex: 1 },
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
