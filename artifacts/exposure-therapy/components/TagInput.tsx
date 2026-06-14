import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useColors } from "@/hooks/useColors";

interface TagInputProps {
  tags: string[];
  onChangeTags: (tags: string[]) => void;
  placeholder?: string;
  suggestions?: string[];
  maxTags?: number;
}

export function TagInput({
  tags,
  onChangeTags,
  placeholder = "Type and press Enter",
  suggestions = [],
  maxTags = 10,
}: TagInputProps) {
  const colors = useColors();
  const [inputValue, setInputValue] = useState("");

  const addTag = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || tags.includes(trimmed) || tags.length >= maxTags) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onChangeTags([...tags, trimmed]);
    setInputValue("");
  };

  const removeTag = (tag: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onChangeTags(tags.filter((t) => t !== tag));
  };

  const handleSubmit = () => {
    addTag(inputValue);
  };

  const unusedSuggestions = suggestions.filter((s) => !tags.includes(s));

  return (
    <View>
      <View style={[styles.inputRow, { borderColor: colors.border, backgroundColor: colors.card }]}>
        <TextInput
          style={[styles.input, { color: colors.foreground, fontFamily: "Inter_400Regular" }]}
          value={inputValue}
          onChangeText={setInputValue}
          placeholder={placeholder}
          placeholderTextColor={colors.mutedForeground}
          onSubmitEditing={handleSubmit}
          returnKeyType="done"
          blurOnSubmit={false}
        />
        <Pressable
          onPress={handleSubmit}
          style={({ pressed }) => [
            styles.addBtn,
            { backgroundColor: colors.primary, opacity: pressed ? 0.8 : 1 },
          ]}
        >
          <Feather name="plus" size={18} color={colors.primaryForeground} />
        </Pressable>
      </View>

      {tags.length > 0 && (
        <View style={styles.tagList}>
          {tags.map((tag) => (
            <Pressable
              key={tag}
              onPress={() => removeTag(tag)}
              style={({ pressed }) => [
                styles.tag,
                {
                  backgroundColor: colors.primary + "22",
                  borderColor: colors.primary + "66",
                  opacity: pressed ? 0.7 : 1,
                },
              ]}
            >
              <Text style={[styles.tagText, { color: colors.primary, fontFamily: "Inter_500Medium" }]}>
                {tag}
              </Text>
              <Feather name="x" size={13} color={colors.primary} style={{ marginLeft: 4 }} />
            </Pressable>
          ))}
        </View>
      )}

      {unusedSuggestions.length > 0 && (
        <View>
          <Text style={[styles.suggestLabel, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
            Quick add
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.suggestionRow}>
              {unusedSuggestions.map((s) => (
                <Pressable
                  key={s}
                  onPress={() => addTag(s)}
                  style={({ pressed }) => [
                    styles.suggestion,
                    {
                      backgroundColor: colors.secondary,
                      borderColor: colors.border,
                      opacity: pressed ? 0.7 : 1,
                    },
                  ]}
                >
                  <Text style={[styles.suggestionText, { color: colors.secondaryForeground, fontFamily: "Inter_400Regular" }]}>
                    {s}
                  </Text>
                </Pressable>
              ))}
            </View>
          </ScrollView>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 12,
    paddingLeft: 16,
    paddingRight: 6,
    paddingVertical: 6,
  },
  input: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 8,
  },
  addBtn: {
    width: 34,
    height: 34,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  tagList: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 12,
  },
  tag: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
  },
  tagText: {
    fontSize: 13,
  },
  suggestLabel: {
    fontSize: 12,
    marginTop: 16,
    marginBottom: 8,
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  suggestionRow: {
    flexDirection: "row",
    gap: 8,
    paddingBottom: 4,
  },
  suggestion: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  suggestionText: {
    fontSize: 13,
  },
});
