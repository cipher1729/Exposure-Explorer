import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React from "react";
import {
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useExposure, type CompletedSession } from "@/context/ExposureContext";

function SessionCard({
  session,
  onReplay,
}: {
  session: CompletedSession;
  onReplay: () => void;
}) {
  const colors = useColors();
  const date = new Date(session.completedAt);
  const dateStr = date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const change = session.anxietyBefore - session.anxietyAfter;
  const isEmotion = session.sessionMode === "emotion";
  const accentColor = isEmotion ? "#7BA3C8" : colors.primary;

  return (
    <View style={[styles.sessionCard, { backgroundColor: colors.card, borderColor: isEmotion ? "#7BA3C822" : colors.border }]}>
      <View style={styles.sessionCardTop}>
        <View style={styles.sessionCardMeta}>
          <View style={styles.sessionTitleRow}>
            <View style={[styles.sessionModeIcon, { backgroundColor: accentColor + "18" }]}>
              <Feather name={isEmotion ? "heart" : "target"} size={11} color={accentColor} />
            </View>
            <Text style={[styles.sessionSituation, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]} numberOfLines={2}>
              {session.situation}
            </Text>
          </View>
          <View style={styles.sessionBottomRow}>
            <View style={styles.sessionMeta}>
              <Feather name="calendar" size={12} color={colors.mutedForeground} />
              <Text style={[styles.sessionMetaText, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
                {dateStr}
              </Text>
            </View>
            {change > 0 && (
              <View style={[styles.anxietyBadge, { backgroundColor: accentColor + "22" }]}>
                <Feather name="trending-down" size={12} color={accentColor} />
                <Text style={[styles.anxietyBadgeText, { color: accentColor, fontFamily: "Inter_500Medium" }]}>
                  −{change}
                </Text>
              </View>
            )}
          </View>
        </View>
        <Pressable
          onPress={onReplay}
          style={({ pressed }) => [
            styles.replayBtn,
            {
              backgroundColor: accentColor + "18",
              borderColor: accentColor + "33",
              opacity: pressed ? 0.7 : 1,
            },
          ]}
        >
          <Feather name="rotate-ccw" size={13} color={accentColor} />
          <Text style={[styles.replayBtnText, { color: accentColor, fontFamily: "Inter_600SemiBold" }]}>
            Replay
          </Text>
        </Pressable>
      </View>
      {session.fears.length > 0 && (
        <View style={styles.fearsRow}>
          {session.fears.slice(0, 2).map((f, i) => (
            <View key={i} style={[styles.fearChip, { backgroundColor: colors.secondary, borderColor: colors.border }]}>
              <Text style={[styles.fearChipText, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]} numberOfLines={1}>
                {f}
              </Text>
            </View>
          ))}
          {session.fears.length > 2 && (
            <Text style={[styles.fearsMore, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
              +{session.fears.length - 2} more
            </Text>
          )}
        </View>
      )}
    </View>
  );
}

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { sessions, setSetup, setScenarios, setSessionMode } = useExposure();

  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? 67 : insets.top;
  const bottomPad = isWeb ? 34 : insets.bottom;

  const handleBegin = () => {
    setSetup({ situation: "", details: "", worstCase: "", fears: [], avoidances: [] });
    setSessionMode("exposure");
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push("/situation");
  };

  const handleFeelItFully = () => {
    setSessionMode("emotion");
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push("/feel-emotion");
  };

  const handleReplay = (session: CompletedSession) => {
    setSetup({
      situation: session.situation,
      details: session.details ?? "",
      worstCase: session.worstCase ?? "",
      fears: session.fears,
      avoidances: session.avoidances,
    });
    setScenarios(session.scenarios ?? []);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push("/session");
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={sessions}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.listContent,
          { paddingTop: topPad + 24, paddingBottom: bottomPad + 120 },
        ]}
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={[styles.logoMark, { backgroundColor: colors.primary + "22", borderColor: colors.primary + "44" }]}>
              <Feather name="wind" size={22} color={colors.primary} />
            </View>
            <Text style={[styles.appName, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>
              FaceIt
            </Text>
            <Text style={[styles.tagline, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
              Guided exposure therapy
            </Text>

            <Pressable
              onPress={handleBegin}
              style={({ pressed }) => [
                styles.beginBtn,
                { backgroundColor: colors.primary, opacity: pressed ? 0.9 : 1 },
              ]}
            >
              <Feather name="target" size={18} color={colors.primaryForeground} />
              <Text style={[styles.beginBtnText, { color: colors.primaryForeground, fontFamily: "Inter_600SemiBold" }]}>
                Exposure Session
              </Text>
            </Pressable>

            <Pressable
              onPress={handleFeelItFully}
              style={({ pressed }) => [
                styles.feelBtn,
                {
                  backgroundColor: "#7BA3C8" + "18",
                  borderColor: "#7BA3C8" + "44",
                  opacity: pressed ? 0.9 : 1,
                },
              ]}
            >
              <Feather name="heart" size={18} color="#7BA3C8" />
              <Text style={[styles.feelBtnText, { color: "#7BA3C8", fontFamily: "Inter_600SemiBold" }]}>
                Feel It Fully
              </Text>
            </Pressable>

            <View style={[styles.infoCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.infoTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>
                How it works
              </Text>
              {[
                { icon: "target", text: "Name the situation you're avoiding" },
                { icon: "alert-circle", text: "Identify your specific fears" },
                { icon: "shield-off", text: "Recognize avoidance behaviors" },
                { icon: "activity", text: "5 minutes of escalating exposure" },
              ].map((item, i) => (
                <View key={i} style={styles.infoRow}>
                  <View style={[styles.infoIconWrap, { backgroundColor: colors.primary + "18" }]}>
                    <Feather name={item.icon as any} size={14} color={colors.primary} />
                  </View>
                  <Text style={[styles.infoText, { color: colors.secondaryForeground, fontFamily: "Inter_400Regular" }]}>
                    {item.text}
                  </Text>
                </View>
              ))}
            </View>

            {sessions.length > 0 && (
              <Text style={[styles.sectionLabel, { color: colors.mutedForeground, fontFamily: "Inter_500Medium" }]}>
                PAST SESSIONS
              </Text>
            )}
          </View>
        }
        renderItem={({ item }) => <SessionCard session={item} onReplay={() => handleReplay(item)} />}
        ListEmptyComponent={null}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 24,
  },
  header: {
    alignItems: "center",
    marginBottom: 8,
  },
  logoMark: {
    width: 56,
    height: 56,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    marginBottom: 16,
  },
  appName: {
    fontSize: 34,
    letterSpacing: -0.5,
    marginBottom: 6,
  },
  tagline: {
    fontSize: 15,
    marginBottom: 32,
  },
  beginBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 28,
    paddingVertical: 16,
    borderRadius: 16,
    width: "100%",
    justifyContent: "center",
    marginBottom: 10,
  },
  beginBtnText: {
    fontSize: 17,
  },
  feelBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 28,
    paddingVertical: 16,
    borderRadius: 16,
    width: "100%",
    justifyContent: "center",
    marginBottom: 24,
    borderWidth: 1,
  },
  feelBtnText: {
    fontSize: 17,
  },
  infoCard: {
    width: "100%",
    borderRadius: 16,
    borderWidth: 1,
    padding: 20,
    marginBottom: 32,
    gap: 14,
  },
  infoTitle: {
    fontSize: 14,
    marginBottom: 2,
    letterSpacing: 0.2,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  infoIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  infoText: {
    fontSize: 14,
    flex: 1,
  },
  sectionLabel: {
    alignSelf: "flex-start",
    fontSize: 11,
    letterSpacing: 1.2,
    marginBottom: 12,
  },
  sessionCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    marginBottom: 10,
  },
  sessionCardTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  sessionCardMeta: {
    flex: 1,
    gap: 8,
  },
  sessionTitleRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  sessionModeIcon: {
    width: 22,
    height: 22,
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
    flexShrink: 0,
  },
  sessionSituation: {
    fontSize: 15,
    lineHeight: 21,
    flex: 1,
  },
  sessionBottomRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  sessionMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  sessionMetaText: {
    fontSize: 12,
  },
  anxietyBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 20,
  },
  anxietyBadgeText: {
    fontSize: 12,
  },
  replayBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    alignSelf: "center",
  },
  replayBtnText: {
    fontSize: 13,
  },
  fearsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "transparent",
  },
  fearChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
    maxWidth: 160,
  },
  fearChipText: {
    fontSize: 12,
  },
  fearsMore: {
    fontSize: 12,
    alignSelf: "center",
  },
});
